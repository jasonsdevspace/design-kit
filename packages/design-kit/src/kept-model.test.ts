// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { queryObjects } from 'node:v8';

import * as fc from 'fast-check';
import { afterAll, afterEach, beforeAll, describe, it, vi } from 'vitest';

import { keepFocus } from './kept.js';

/*
 * Kept focus against a small model of where focus truly is, driven by random runs of focus changes
 * on one fixed page and checked after every step. jsdom stands in for the browser, with what it
 * leaves out added by the driver: focus refused to an element inside an inert one, focus dropped
 * from a control that stops holding it, as the browser does at its next frame, and the window going
 * away and coming back. The engines differ in two ways design-kit reads, so each profile sets them
 * as flags: Chromium fires no focus events for a script's moves while the window is away, and
 * Chromium alone fires `focusout` as a focused control is removed. Each run is one command list
 * from its own seed, read from `KEPT_MODEL_SEED` and the run's index, and `KEPT_MODEL_RUNS` sets
 * how many runs each profile makes. A failure is shrunk and printed as the values of
 * `KEPT_MODEL_SEED`, `KEPT_MODEL_RUNS`, `KEPT_MODEL_PATH` and `KEPT_MODEL_REPLAY` that run it
 * again, with its commands and its error.
 *
 * Every run is held to rules that hold with no excuse: one move for each loss design-kit reads, no
 * move while the window is away, none off an element a person or a script focused, none onto a
 * stopped watch's place and only onto a running watch's place or a home, and nothing left once the
 * last watch stops. Beside them, the owed check holds the cases design-kit promises, read by the
 * trigger's own words: where the control design-kit keeps is removed or can no longer hold focus by
 * an attribute on its line, and nothing has moved focus or pressed since, a place the loss owes
 * that takes focus has to have taken it, and the first of them in the order of record 48.
 */

/** The seed `test:run` holds, so the run that blocks is the same on every machine. */
const SEED = Number(process.env['KEPT_MODEL_SEED'] ?? 1349);

/** Runs for each engine profile, bounded so the file stays within a unit test's time. */
const RUNS = Number(process.env['KEPT_MODEL_RUNS'] ?? 300);

/** The path fast-check prints with a failure, which replays that one run and its shrinking. */
const PATH = process.env['KEPT_MODEL_PATH'];

/** The commands' own replay path, printed beside them, which `fc.commands` needs with the path. */
const REPLAY = process.env['KEPT_MODEL_REPLAY'];

/** This file's folder, the package's sources. */
const HERE = dirname(fileURLToPath(import.meta.url));

/**
 * How long a landing may take after the loss that asks it, two frames and a task, with room, which
 * both runs are given once more after their last step.
 */
const LANDS_WITHIN = 64;

/** How long the focus a landing put down stands in: design-kit's own second, from the landing. */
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
    'unwatched-control',
    'outside',
] as const;

/** What a script or a key may focus: every button and the main content. */
const FOCUSABLE = [...BUTTONS, 'home'] as const;

/** What a removal or an attribute may reach: every element but the main content. */
const ELEMENTS = [...BUTTONS, ...PARTS, 'open-host', 'closed-host', 'unwatched-host'] as const;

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
 * control outside it, a closed shadow host in the inner part whose root holds a control and no
 * watched part, and a control outside every part.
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
                <div id="unwatched-host"></div>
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
 * Whether a kept node can no longer hold focus as design-kit is written to see it: gone, hidden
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

/**
 * A loss of the control design-kit keeps, kept until the move or until a landing's time has passed.
 * One made while the window is away is timed from its return, as design-kit reads it then.
 */
type Due = {
    at: number;
    /**
     * The running watches whose parts held the control, any of which may land, less any stopped
     * since.
     */
    readonly by: Set<Part>;
    /**
     * Where a move must land where focus stays on the body: the places of the watches running
     * around each part that kept the control, and the main content for a part in the page's own
     * root. Absent where design-kit is not held to land, as for a watch attached in the task.
     */
    readonly owed?: { readonly parts: Set<Part>; readonly main: boolean };
    /** The part that kept the control, whose watch's stop ends the read the loss asked. */
    readonly asker?: Part;
    /**
     * Whether a focus, a press, a change of sight or the stop of the asking part's watch came
     * since, which ends the read, so the owed move is not checked.
     */
    disturbed: boolean;
    /**
     * Whether a watch was attached in the task of the loss, which the records do not say lands for
     * it, so neither the owed move nor its order is checked, and the always-true rules alone hold
     * it.
     */
    readonly attached?: true;
};

/** The page, the watches and what the model reads of them. */
type Real = {
    readonly profile: Profile;
    /** The `keepFocus` the run watches with: the `keepFocus` under test's, or a check's own. */
    readonly kit: typeof keepFocus;
    readonly element: (name: Name) => Element;
    readonly part: (name: Part) => Element;
    readonly roots: readonly ShadowRoot[];
    /** Where each element first sat: its parent and the elements after it there. */
    readonly origins: ReadonlyMap<
        string,
        { readonly parent: Node; readonly after: readonly string[] }
    >;
    readonly stops: Map<Part, { readonly abort: AbortController; readonly stop: () => void }>;
    /** Where focus truly is, read from the page down into every shadow root, else null. */
    readonly deep: () => Element | null;
    away: boolean;
    /**
     * The node design-kit keeps, by the innermost running part around it, as design-kit last heard
     * it: from a focus event it hears, and read again as the window comes back.
     */
    keepers: Map<Part, Element>;
    dues: Due[];
    /** design-kit's focus moves in the current run of time steps, with where each landed. */
    moves: Element[];
    /** Whether the steps since the last driver step only let time pass. */
    timeRun: boolean;
    /** Where focus was as the current run of time steps began. */
    timeFrom: Element | null;
    /** Where focus was at the last focus event the driver heard, so one move counts once. */
    seen: Element | null;
    /** When design-kit's first move in the current run of time steps landed. */
    movedAt: number;
    /**
     * The place design-kit's last move landed on, until a person or a script focuses anything, so a
     * move off any other element is a move off focus someone put there.
     */
    kitPlace: Element | null;
    /** The node a watch stopped in this task kept, which the watch around it may take. */
    rekeep: Element | null;
    /** What each step that picks its element as it runs took, in order, for a failure's message. */
    readonly trail: string[];
};

/** A listener design-kit added and has not taken off, and what the driver handed the DOM for it. */
type Listening = {
    readonly target: EventTarget;
    readonly type: string;
    readonly listener: EventListenerOrEventListenerObject;
    readonly capture: boolean;
    readonly called: EventListenerOrEventListenerObject;
};

/** The listeners design-kit adds that are still on, and the observers still connected. */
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
// design-kit reaches through the document's view.
const view = document.defaultView!;
const viewAdd = methodOf<Add>(view, 'addEventListener');
const viewRemove = methodOf<Remove>(view, 'removeEventListener');
const focus = methodOf<(this: HTMLElement, options?: FocusOptions) => void>(
    HTMLElement.prototype,
    'focus'
);

/** Lets every microtask design-kit queues run, the observer's and `focusout`'s among them. */
const settled = async () => {
    for (let turn = 0; turn < 20; turn += 1) await Promise.resolve();
};

/** Adds a listener the driver keeps, which the count of design-kit's listeners leaves out. */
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

/** The document's own `hasFocus`, which the driver stands in for while the window is away. */
const hasFocus = methodOf<() => boolean>(Document.prototype, 'hasFocus');

beforeAll(() => {
    // The document lacks focus while the window is away, which jsdom does not know.
    Document.prototype.hasFocus = function (this: Document) {
        return !current?.away && hasFocus.call(this);
    };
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
    Object.assign(Document.prototype, { hasFocus });
    Object.assign(HTMLElement.prototype, { focus });
    Object.assign(EventTarget.prototype, { addEventListener: add, removeEventListener: remove });
    Object.assign(view, { addEventListener: viewAdd, removeEventListener: viewRemove });
    vi.unstubAllGlobals();
});

afterEach(() => {
    vi.useRealTimers();
});

/** Builds the page, the driver's listeners and an empty model for one run. */
const pageFor = (profile: Profile, kit: typeof keepFocus): Real => {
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
    const unwatchedRoot = document
        .getElementById('unwatched-host')!
        .attachShadow({ mode: 'closed' });
    unwatchedRoot.innerHTML = '<button id="unwatched-control">Unwatched control</button>';
    const closed = new Map<Element, ShadowRoot>(
        [closedRoot, unwatchedRoot].map((root) => [root.host, root])
    );
    const elements = new Map<string, Element>();
    for (const root of [document, openRoot, closedRoot, unwatchedRoot])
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
        kit,
        element,
        part: (name) => element(name),
        roots: [openRoot, closedRoot, unwatchedRoot],
        origins,
        stops: new Map(),
        deep: () => {
            let at = document.activeElement;
            for (;;) {
                const root = (at && closed.get(at)) ?? at?.shadowRoot;
                const inner = root?.activeElement;
                if (!inner) break;
                at = inner;
            }
            return at && at !== document.body ? at : null;
        },
        away: false,
        keepers: new Map(),
        dues: [],
        moves: [],
        timeRun: false,
        timeFrom: null,
        seen: null,
        movedAt: 0,
        kitPlace: null,
        rekeep: null,
        trail: [],
    };
    return real;
};

/**
 * The driver's own listeners, kept apart from design-kit's: one that notes each move focus makes
 * while time passes, and one that holds back every focus event of an element while the window is
 * away, in the Chromium profile. Both sit on each shadow root as well as the window, since jsdom
 * delivers a focus event inside a shadow root to listeners there that a stop at the window does not
 * hold back, and a move within the root reaches no listener outside it.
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

/** The closed shadow root a node sits in, else null. */
const closedRootOf = (node: Node): ShadowRoot | null => {
    const root = node.getRootNode();
    return root instanceof ShadowRoot && root.mode === 'closed' ? root : null;
};

/** The node a watch hears for a control: the control, or the host of a closed root around it. */
const seenBy = (real: Real, control: Element, part: Part): Element => {
    const root = closedRootOf(control);
    return root && real.part(part).getRootNode() !== root ? root.host : control;
};

/** The innermost running watched part around a node, through every shadow root. */
const innermost = (real: Real, node: Node): Part | undefined => {
    for (let at = outward(node); at; at = outward(at)) {
        const part = PARTS.find((name) => real.part(name) === at);
        if (part && running(real, part)) return part;
    }
    return undefined;
};

/**
 * The watch that keeps the control and the node it keeps, as the reference sets it: the innermost
 * running part around the control, through every shadow root, which hears it first, and the
 * control, or the host of a closed root around it that the part sits outside.
 */
const keepersOf = (real: Real, control: Element | null): Map<Part, Element> => {
    const keepers = new Map<Part, Element>();
    const part = control && innermost(real, control);
    if (part) keepers.set(part, seenBy(real, control, part));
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
 * Whether design-kit reads focus again on a `focusout` from the element given: one that was inside
 * a running part, still on the page or removed in a profile that fires it then, while the node the
 * kit keeps is still on the page.
 */
const heardOut = (real: Real, before: Element | null, inPart: boolean): boolean => {
    const kept = [...real.keepers.values()];
    return (
        inPart &&
        (!!before?.isConnected || real.profile.removalFocusout) &&
        kept.length > 0 &&
        kept.every((node) => node.isConnected)
    );
};

/**
 * Reads focus after a step the driver took, so the model follows where it truly is, and what the
 * kit keeps follows where design-kit hears it: a `focusin` inside a running part, or a `focusout`
 * from one while the node it keeps is still on the page, which reads focus again. Chromium's
 * profile hears neither while the window is away, and a removal fires no `focusout` in a profile
 * that gives none. Any move onto an element, or a press, is the visitor's or the page's, so no loss
 * before it is owed a move.
 */
const followFocus = (
    real: Real,
    before: Element | null,
    pressed = false,
    inPart = !!before && !!innermost(real, before)
) => {
    const now = real.deep();
    if (pressed || now) for (const due of real.dues) due.disturbed = true;
    if (now === before) return;
    if (real.away && real.profile.silentAway) return;
    if (heardOut(real, before, inPart) || (now && innermost(real, now)))
        real.keepers = keepersOf(real, now);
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

/**
 * The keeper, its node, the running watches around its node and whether its part is in the page's
 * own root.
 */
type Chain = {
    readonly keeper: Part;
    readonly node: Element;
    readonly parts: ReadonlySet<Part>;
    readonly main: boolean;
};

/** The keeper's chain, read while its node is on the page, before a change. */
const chainsOf = (real: Real): Chain[] =>
    [...real.keepers].map(([part, node]) => ({
        keeper: part,
        node,
        parts: holding(real, node),
        main: real.part(part).getRootNode() === document,
    }));

/**
 * Where a move is owed after a change: the chain of a keeper whose node the change took, by the
 * trigger's own words, gone from the page, hidden through every host, inert in its own root or
 * disabled.
 */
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

/** The DOM's own observer, which the count of design-kit's observers leaves out. */
const Observer = MutationObserver;

/**
 * An observer of the line design-kit observes, from the node it keeps out to the document through
 * every host, with design-kit's own options, so the model knows whether design-kit's observer
 * delivers.
 */
const lineOf = (real: Real): MutationObserver => {
    const observer = new Observer(() => undefined);
    const [node] = real.keepers.values();
    for (let at: Node | null | undefined = node; at; at = outward(at))
        observer.observe(at, {
            childList: at !== node,
            attributeFilter: ['hidden', 'inert', 'disabled'],
        });
    return observer;
};

/**
 * Records a loss: the running watches around the node design-kit kept, and those attached in the
 * task, any of which may land, and where the move is owed, unless a watch was attached in the task.
 */
const pushDue = (
    real: Real,
    kept: readonly Chain[],
    owed: Due['owed'],
    attached: readonly Part[] | null
) => {
    // A watch stopped in the task is passed over, even once its part is watched again.
    const still = (part: Part) => running(real, part);
    real.dues.push({
        at: performance.now(),
        by: new Set([
            ...kept.flatMap(({ parts }) => [...parts].filter(still)),
            ...(attached ?? []),
        ]),
        ...(owed && !attached
            ? { owed: { parts: new Set([...owed.parts].filter(still)), main: owed.main } }
            : {}),
        ...(kept[0] ? { asker: kept[0].keeper } : {}),
        disturbed: !!attached,
        ...(attached ? { attached: true as const } : {}),
    });
};

/**
 * Runs a change to the page and records the loss it brings: a due wherever the node design-kit
 * keeps, by a watch still running after the change, can no longer hold focus as design-kit is
 * written to see it, owing a move to the places of the watches around that node. A change may share
 * its task with a second step, which the act runs too. A watch stopped in that task moves nothing
 * for the control it kept, even where the page took it away just before, as record 48 has it. A
 * watch attached in that task may land for the loss of the control that truly had focus, and the
 * model leaves that loss unchecked, since the records do not say whether it lands. design-kit lets
 * go of a node it saw lost.
 */
const change = async (real: Real, act: () => void, attached = false) => {
    const control = real.deep();
    const chains = chainsOf(real);
    const aroundIt = control ? PARTS.filter((part) => around(real.part(part), control)) : [];
    // Read before the change, which may take the control out of every part.
    const inPart = !!control && !!innermost(real, control);
    // A change alone leaves a loss on its way owed, since only a focus, a press or a change of
    // sight stops its read.
    const line = lineOf(real);
    act();
    const touched = line.takeRecords().length > 0;
    line.disconnect();
    await settled();
    const kept = chains.filter(({ keeper }) => running(real, keeper));
    const owed = owedFrom(kept);
    // A change on the line design-kit observes that leaves the node able to hold focus has
    // design-kit read focus from the page, as a node moved with focus kept or a move no event told
    // of may have changed it.
    if (touched && !owed && kept.length) real.keepers = keepersOf(real, real.deep());
    rekept(real);
    const after = aroundIt.filter((part) => running(real, part));
    const lost = attached && !!control && !canHold(control) && after.length > 0;
    if (owed || lost) pushDue(real, kept, owed, attached ? after : null);
    if (owed) real.keepers = new Map();
    await fixup(real);
    followFocus(real, control, false, inPart);
};

/** Ends a run of time steps where a driver step comes next. */
const driverStep = (real: Real) => {
    real.timeRun = false;
    real.moves = [];
};

/** Checks that no timer, frame, listener or connected observer of design-kit is left. */
const nothingLeft = (real: Real, when: string) => {
    if (real.stops.size) return;
    expect(vi.getTimerCount() === 0, `${when}: ${vi.getTimerCount()} timers or frames are left`);
    expect(
        listening.size === 0,
        `${when}: ${[...listening].map(({ type }) => type).join(', ')} listeners are left`
    );
    expect(connected.size === 0, `${when}: ${connected.size} observers are left connected`);
};

/** How many watched parts sit around a part, so the innermost sorts first. */
const depthOf = (real: Real, part: Part): number =>
    PARTS.filter((other) => other !== part && around(real.part(other), real.part(part))).length;

/**
 * The places a loss lands on, in record 48's order: the target of the innermost running part that
 * kept the control, then each running part around it outward, then the page's main content, where
 * a part in the page's own root kept it. A loss the model owes no move for is read from the
 * running parts that held the control, and may land on the main content.
 */
const orderFor = (real: Real, { by, owed }: Due): Element[] =>
    [...(owed?.parts ?? by)]
        .filter((part) => running(real, part))
        .sort((one, other) => depthOf(real, other) - depthOf(real, one))
        .map((part) => real.element(PLACE[part]))
        .concat(owed?.main !== false ? [real.element('home')] : []);

/**
 * Checks the move design-kit made while time passed, and what the model reads from it. The first
 * four checks hold with no excuse: one move for a loss, none while the window is away, none off an
 * element a person or a script focused, which is anything but the body and the place design-kit's
 * own last move landed on, and none onto a stopped watch's place or anywhere but a running watch's
 * place or a home. Then the move answers a loss, and lands on the first place that loss owes, the
 * floor the order of record 48 sets.
 */
const checkMove = (real: Real, to: Element) => {
    expect(real.moves.length === 1, `focus moved ${real.moves.length} times for one change`);
    expect(!real.away, `focus moved to ${to.id} while the window was away`);
    expect(
        real.timeFrom === null || real.timeFrom === real.kitPlace,
        `focus moved off ${real.timeFrom?.id} though the driver did not move it`
    );
    for (const part of PARTS)
        if (!running(real, part))
            expect(to !== real.element(PLACE[part]), `focus landed on stopped ${part}'s place`);
    expect(
        to.id === 'home' || PARTS.some((part) => running(real, part) && to.id === PLACE[part]),
        `focus landed on ${to.id}, no running watch's place or home`
    );
    const answered = real.dues.filter(({ by }) => [...by].some((part) => running(real, part)));
    expect(answered.length > 0, `focus moved to ${to.id} with no loss of a control that had focus`);
    // A loss a focus or a press came after stops its read, so only the others rank.
    const ranked = answered.filter(({ attached, disturbed }) => !attached && !disturbed);
    const firsts = ranked.map((due) => orderFor(real, due).find((place) => canHold(place)));
    const named = firsts.flatMap((one) => (one ? [one.id] : []));
    expect(
        !ranked.length || firsts.includes(to),
        named.length
            ? `focus landed on ${to.id}, though ${named.join(' or ')} came first and takes focus`
            : `focus landed on ${to.id}, though no place the loss owes takes focus`
    );
    real.dues = [];
    real.kitPlace = to;
    real.keepers = keepersOf(real, to);
};

/**
 * The owed check: each loss whose landing's time has passed with no move, while the window is
 * here, where nothing has moved focus off the body or pressed since and a place it owes can take
 * focus, should have landed there.
 */
const checkOwed = (real: Real) => {
    if (real.away) return;
    const now = performance.now();
    for (const due of real.dues) {
        if (now - due.at < LANDS_WITHIN || !due.owed || due.disturbed || real.deep()) continue;
        const open = orderFor(real, due).find((place) => canHold(place));
        expect(!open, `a lost control's move did not land, though ${open?.id} takes focus`);
    }
    real.dues = real.dues.filter(({ at }) => now - at < LANDS_WITHIN);
};

/** Lets the time given pass, then checks every move design-kit made in it. */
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
        if (this.can(real)) await this.act(real);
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
        real.kitPlace = null;
        // A visitor's move comes with a key press, which ends a stand-in, and a script's with none.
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
        document.body.dispatchEvent(
            new PointerEvent('pointerdown', { bubbles: true, composed: true })
        );
        (before as HTMLElement | null)?.blur();
        await settled();
        followFocus(real, before, true);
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
        // design-kit reads focus again as the window comes back, where it keeps a node still on the
        // page, and hears the focusin of an element inside a part. A loss while away is read
        // from now, and one followed by a focus on an element is the visitor's or the page's.
        const kept = [...real.keepers.values()];
        if (
            (kept.length && kept.every((node) => node.isConnected)) ||
            (now && innermost(real, now))
        )
            real.keepers = keepersOf(real, now);
        for (const due of real.dues) {
            due.at = performance.now();
            if (now) due.disturbed = true;
        }
    },
    (real) => real.away
);

/**
 * A change to the page that runs in the task it is given, on its own or beside a second step: what
 * it is called, whether it can run, and the change itself.
 */
type PageChange = {
    readonly label: string;
    readonly can: (real: Real) => boolean;
    readonly apply: (real: Real) => void;
};

/** Removes an element, with the `focusout` Chromium fires where focus was inside it. */
const removeNow = (real: Real, element: Element) => {
    const control = real.deep();
    if (real.profile.removalFocusout && control && around(element, control))
        control.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true }));
    element.remove();
};

type Attribute = 'hidden' | 'inert' | 'disabled';

/**
 * Puts a removed element back where the page first had it, before the first of its first siblings
 * still in that parent, so a run that removed a part can watch it again.
 */
const putBackChange = (name: (typeof ELEMENTS)[number]): PageChange => ({
    label: `put ${name} back`,
    can: (real) => real.element(name).parentNode !== real.origins.get(name)!.parent,
    apply: (real) => {
        const element = real.element(name);
        const { parent, after } = real.origins.get(name)!;
        const next = after
            .map((id) => real.element(id as Name))
            .find((one) => one.parentNode === parent);
        parent.insertBefore(element, next ?? null);
    },
});

const removal = (name: (typeof ELEMENTS)[number]): PageChange => ({
    label: `remove ${name}`,
    can: (real) => real.element(name).isConnected,
    apply: (real) => removeNow(real, real.element(name)),
});

const toggle = (name: (typeof ELEMENTS)[number], attr: Attribute, on: boolean): PageChange => ({
    label: `${on ? 'set' : 'clear'} ${attr} on ${name}`,
    can: (real) => real.element(name).hasAttribute(attr) !== on,
    apply: (real) => real.element(name).toggleAttribute(attr, on),
});

/**
 * The focused control, or the element the given number of steps out from it, short of the main
 * content. A control is disabled itself, since `disabled` on an element around it does nothing.
 */
const focusedOr = (real: Real, how: 'remove' | Attribute, out: number): Element | null => {
    let element = real.deep();
    for (let step = how === 'disabled' ? 0 : out; element && step > 0; step -= 1) {
        let next = outward(element);
        while (next && next.nodeType !== 1) next = outward(next);
        // Every element of the fixed page has an id, so one without is the body or above.
        if (!next || !(next as Element).id || (next as Element).id === 'home') break;
        element = next as Element;
    }
    return element && element.id !== 'home' ? element : null;
};

/**
 * Takes away the focused control, or the element the given number of steps out from it, so a run
 * often loses a control that has focus. Its label stays the same in every run, so a shrunk run
 * never names an element an earlier run took, and what it took goes on the trail.
 */
const loseFocusedChange = (how: 'remove' | Attribute, out: number): PageChange => {
    const verb = how === 'remove' ? 'remove' : `set ${how} on`;
    return {
        label: `${verb} the focused control or ${out} out`,
        can: (real) => !!focusedOr(real, how, out),
        // Run after a change in the same task, it may find focus gone, and then takes nothing.
        apply: (real) => {
            const element = focusedOr(real, how, out);
            if (!element) return;
            real.trail.push(`${verb} ${element.id}`);
            if (how === 'remove') removeNow(real, element);
            else element.toggleAttribute(how, true);
        },
    };
};

/** A change to the page as a step of its own. */
const changeStep = ({ label, can, apply }: PageChange) =>
    new Command(
        label,
        async (real) => {
            driverStep(real);
            await change(real, () => apply(real));
        },
        can
    );

const putBack = (name: (typeof ELEMENTS)[number]) => changeStep(putBackChange(name));
const removeOne = (name: (typeof ELEMENTS)[number]) => changeStep(removal(name));
const attribute = (name: (typeof ELEMENTS)[number], attr: Attribute, on: boolean) =>
    changeStep(toggle(name, attr, on));
const loseFocused = (how: 'remove' | Attribute, out: number) =>
    changeStep(loseFocusedChange(how, out));

/** Watches a part with its own place as the target, as a page attaches it. */
const watch = (real: Real, part: Part) => {
    const abort = new AbortController();
    const stop = real.kit(real.part(part), PLACE[part], { signal: abort.signal });
    real.stops.set(part, { abort, stop });
};

/**
 * Stops a part's watch, by its signal or its function, and forgets what it kept, noting the node
 * so the watch around it can take it once the task is done.
 */
const unwatch = (real: Real, part: Part, how: 'abort' | 'function') => {
    const { abort, stop } = real.stops.get(part)!;
    real.stops.delete(part);
    if (how === 'abort') abort.abort();
    else stop();
    const node = real.keepers.get(part);
    if (node) real.rekeep = node;
    real.keepers.delete(part);
    // A stopped watch's places are passed over for a loss before the stop, even once the part is
    // watched again.
    for (const due of real.dues) {
        due.by.delete(part);
        due.owed?.parts.delete(part);
        // A stop ends the read its own part's loss asked.
        if (due.asker === part) due.disturbed = true;
    }
};

/**
 * What design-kit does a microtask after a stop: the node the stopped watch kept goes to the
 * running part around it, where the node still holds focus and has it.
 */
const rekept = (real: Real) => {
    const node = real.rekeep;
    real.rekeep = null;
    const now = real.deep();
    if (node && canHold(node) && now && around(node, now)) real.keepers = keepersOf(real, now);
};

/** Checks that a stopped watch left nothing on its part, and nothing at all once none runs. */
const stopped = (real: Real, part: Part) => {
    const element = real.part(part);
    expect(
        ![...listening].some(({ target }) => target === element),
        `stopped ${part} left a listener on its part`
    );
    nothingLeft(real, `after stopping ${part}`);
};

/**
 * Where focus is as design-kit reads it from near a node: through every open root and each closed
 * root around that node, and as the host of any other closed root.
 */
const kitSees = (real: Real, near: Node): Element | null => {
    let seen = real.deep();
    for (let at: Node | null = seen; at; at = outward(at))
        if (at instanceof ShadowRoot && at.mode === 'closed' && !around(at, near)) seen = at.host;
    return seen;
};

/**
 * Has the model read where focus is after an attach, as the watch reads it: a control kept inside
 * the part that still has focus, else focus inside the part read from the part, else a control kept
 * elsewhere that still has focus, else focus read from the part.
 */
const attached = (real: Real, part: Part) => {
    const element = real.part(part);
    const inside = kitSees(real, element);
    const [kept] = real.keepers.values();
    const still = !!kept && kitSees(real, kept) === kept;
    const read =
        still && (around(element, kept) || !inside || !around(element, inside)) ? kept : inside;
    real.keepers = keepersOf(real, read);
};

const attach = (part: Part) =>
    new Command(
        `watch ${part}`,
        async (real) => {
            driverStep(real);
            watch(real, part);
            await settled();
            attached(real, part);
        },
        (real) => !running(real, part)
    );

const stopWatch = (part: Part, how: 'abort' | 'function') =>
    new Command(
        `stop ${part} by ${how === 'abort' ? 'its signal' : 'its function'}`,
        async (real) => {
            driverStep(real);
            unwatch(real, part, how);
            await settled();
            rekept(real);
            stopped(real, part);
        },
        (real) => running(real, part)
    );

/**
 * A second step a page change shares its task with: an attach, a stop, a script's focus or a
 * second change, with what the model reads once the task has settled.
 */
type Beside = PageChange & {
    readonly attaches?: true;
    readonly focuses?: true;
    readonly after?: (real: Real) => void;
};

const besideAttach = (part: Part): Beside => ({
    label: `watch ${part}`,
    can: (real) => !running(real, part),
    apply: (real) => watch(real, part),
    attaches: true,
    after: (real) => {
        attached(real, part);
    },
});

const besideStop = (part: Part, how: 'abort' | 'function'): Beside => ({
    label: `stop ${part} by ${how === 'abort' ? 'its signal' : 'its function'}`,
    can: (real) => running(real, part),
    apply: (real) => unwatch(real, part, how),
    after: (real) => stopped(real, part),
});

const besideFocus = (name: (typeof FOCUSABLE)[number]): Beside => ({
    label: `focus ${name} by script`,
    can: () => true,
    apply: (real) => (real.element(name) as HTMLElement).focus(),
    focuses: true,
});

/**
 * A page change and a second step in one task, in the order given, with the microtasks settled
 * once after both, as a page's handler or a framework's commit runs them.
 */
const sameTask = (first: PageChange, second: Beside, secondFirst: boolean) => {
    const [one, two] = secondFirst ? [second, first] : [first, second];
    return new Command(
        `${one.label}, then ${two.label}, in one task`,
        async (real) => {
            driverStep(real);
            // A script's focus first moves focus before the change reads it, still in the task,
            // so the loss is charged to the control the script focused.
            if (second.focuses && secondFirst) {
                const before = real.deep();
                second.apply(real);
                followFocus(real, before);
                await change(real, () => first.apply(real));
                return;
            }
            await change(
                real,
                () => {
                    one.apply(real);
                    two.apply(real);
                },
                !!second.attaches
            );
            second.after?.(real);
        },
        (real) => first.can(real) && second.can(real)
    );
};

const frame = new Command('run a frame', (real) => pass(real, 16));
const settle = new Command('settle', (real) => pass(real, 100));
const waitStandIn = new Command('wait out the stand-in', async (real) => {
    await pass(real, STAND_IN);
    nothingLeft(real, 'after the stand-in');
});

/** A page change for a step that shares its task: mostly one that takes the focused control. */
const pageChange: fc.Arbitrary<PageChange> = fc.oneof(
    {
        weight: 3,
        arbitrary: fc
            .tuple(
                fc.constantFrom<'remove' | Attribute>('remove', 'hidden', 'inert', 'disabled'),
                fc.nat(3)
            )
            .map(([how, out]) => loseFocusedChange(how, out)),
    },
    { weight: 1, arbitrary: fc.constantFrom(...ELEMENTS).map(removal) },
    { weight: 1, arbitrary: fc.constantFrom(...ELEMENTS).map(putBackChange) },
    {
        weight: 1,
        arbitrary: fc
            .tuple(
                fc.constantFrom(...ELEMENTS),
                fc.constantFrom<Attribute>('hidden', 'inert'),
                fc.boolean()
            )
            .map(([name, attr, on]) => toggle(name, attr, on)),
    }
);

/** What shares a task with a page change: an attach, a stop, a script's focus or a change. */
const beside: fc.Arbitrary<Beside> = fc.oneof(
    fc.constantFrom(...PARTS).map(besideAttach),
    fc
        .tuple(
            fc.constantFrom(...PARTS),
            fc.constantFrom<'abort' | 'function'>('abort', 'function')
        )
        .map(([part, how]) => besideStop(part, how)),
    fc.constantFrom(...FOCUSABLE).map(besideFocus),
    pageChange
);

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
        },
        {
            weight: 3,
            arbitrary: fc
                .tuple(pageChange, beside, fc.boolean())
                .map(([first, second, secondFirst]) => sameTask(first, second, secondFirst)),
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

/** How many runs have started in this worker, which sets when the next collection comes. */
let started = 0;

/** How many runs go between collections. */
const COLLECT_EVERY = 50;

/**
 * Ends the task and collects. jsdom makes a Range at each focus, moves it onto the body as the
 * page goes, and reads every one at each change to the body, which keeps them all alive through
 * the task. Unfreed, they make each run cost more than the one before it.
 */
const collect = async () => {
    const gc = (globalThis as { gc?: () => void }).gc;
    if (!gc)
        throw new Error(
            'The model test collects between its runs and needs node --expose-gc, which vitest.config.ts gives its workers.'
        );
    await new Promise((resolve) => setImmediate(resolve));
    gc();
};

/** What one run played: what its steps took, and the error it ended on, if any. */
type Played = {
    readonly trail: readonly string[];
    readonly failure?: { readonly error: unknown };
};

/** The last step of every run, which gives a landing owed after the steps its time. */
const tail = new Command("let a landing's time pass", (real) => pass(real, LANDS_WITHIN));

/**
 * One run on its own page, which it cleans up however it ends, with the `keepFocus` given and
 * every part watched, held to the model.
 */
const play = async (
    profile: Profile,
    steps: Iterable<Step>,
    kit: typeof keepFocus
): Promise<Played> => {
    // Only what design-kit asks of the clock, since jsdom's focus sets immediates of its own that a
    // count of design-kit's timers would take for a leak.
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
    const real = pageFor(profile, kit);
    current = real;
    const off = driverListeners(real);
    // Every part starts watched, so a run spends its steps on focus and the page.
    for (const part of PARTS) watch(real, part);
    await settled();
    let failure: Played['failure'];
    try {
        await fc.asyncModelRun(() => ({ model: {}, real }), steps);
        await tail.run({}, real);
        for (const { stop } of real.stops.values()) stop();
        real.stops.clear();
        await settled();
        nothingLeft(real, 'after every watch stopped');
    } catch (error) {
        failure = { error };
    } finally {
        for (const { stop } of real.stops.values()) stop();
        real.stops.clear();
        await settled();
        vi.clearAllTimers();
        vi.useRealTimers();
        off();
        // Whatever a failed run left on is taken off, so the next run starts on a quiet page.
        for (const { target, type, called, capture } of listening)
            (target === view ? viewRemove : remove).call(target, type, called, capture);
        for (const observer of [...connected]) observer.disconnect();
        listening.clear();
        connected.clear();
        document.body.innerHTML = '';
        current = undefined;
    }
    return { trail: real.trail, ...(failure ? { failure } : {}) };
};

/**
 * Runs the steps given on a fresh page under the profile given, after the run before it has
 * cleaned up, and throws the run's failure, if any.
 */
const runSteps = async (
    profile: Profile,
    steps: Iterable<Step>,
    kit: typeof keepFocus = keepFocus
): Promise<void> => {
    const before = previous;
    let done = () => {};
    previous = new Promise((resolve) => {
        done = resolve;
    });
    await before;
    try {
        if (started++ % COLLECT_EVERY === 0) await collect();
        const played = await play(profile, steps, kit);
        if (played.failure) throw played.failure.error;
    } finally {
        done();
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

/** How many failures are shrunk, each within the limit, the rest printed as found. */
const SHRUNK_AT_MOST = 3;

/**
 * How long a profile's runs may take, so a slow run times out red: fifteen milliseconds a run,
 * over seven times the two a run costs on a laptop in every profile, measured at 2000 runs with
 * no replay, so a slower runner stays within it, the shrinking it may ask, and ten seconds to
 * spare.
 */
const RUNS_TIMEOUT = 10_000 + RUNS * 15 + SHRUNK_AT_MOST * SHRINK_LIMIT;

/**
 * Runs one generated command list under the profile, from the seed given, with the path and
 * replay path given where a failure is replayed. A failure is shrunk only where asked, and then
 * only for the time the limit allows.
 */
const runOnce = async (profile: Profile, seed: number, shrink: boolean): Promise<Run> => {
    let run: Run | undefined;
    // With no default reporter a failure never throws here. The last plugin keeps the run's
    // details, so the caller prints a failure as the line that replays it.
    await fc.assert(
        fc.property(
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
            noDefaultPlugins: true,
            plugins: [
                ...(shrink
                    ? [fc.interruptAfterTimeLimit(SHRINK_LIMIT, { failOnInterrupt: true })]
                    : []),
                () => ({
                    onAllRunsComplete: (details: Run) => {
                        run = details;
                    },
                }),
            ],
            ...(shrink ? {} : { endOnFailure: true }),
            ...(PATH ? { path: PATH } : {}),
        }
    );
    if (!run) throw new Error('fast-check finished a run without its details');
    return run;
};

/** What one check of a command list gives. */
type Run = fc.RunDetails<[Iterable<Step>]>;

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
const reportFailure = async (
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
    // Each run is checked on its own, so one failure never keeps the runs after it from finding
    // another.
    it.for(PROFILES)(
        'holds every rule and every owed landing under the $name profile',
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
                        await reportFailure(profile, seed, run, failures.length < SHRUNK_AT_MOST)
                    );
            }
            console.log(`${profile.name}: ${index} of ${RUNS} runs finished`);
            expect(!failures.length, `Runs that failed:\n${failures.join('\n')}`);
        }
    );
});

/** The record that states what kept focus promises, and what it does not watch. */
const RECORD = '0056-kept-focus-reads-a-loss-once-and-lands-only-where-focus-is-still-free.md';

/** The sentence of what kept focus does not watch, which the owed check reads its cases by. */
const NOT_WATCHED =
    "Focus inside a closed shadow root outside every watched part in that root, a move of focus inside an open shadow root between two controls outside every watched part in that root, a part or frame moved to another document, a change inside a host's shadow tree the part is slotted through, a control hidden by a class or a style, an `inert` set outside the shadow root the control is in, and a move that takes the control out and puts it back are not watched, and focus stays where the browser leaves it. A loss while the window lacks focus moves focus as the window comes back.";

describe('the sentence the owed check reads its cases by', () => {
    it('is in its record as the model reads it', () => {
        const text = readFileSync(join(HERE, '../../../docs/decisions', RECORD), 'utf8').replace(
            /\s+/g,
            ' '
        );
        expect(text.includes(NOT_WATCHED), `${RECORD} no longer says: ${NOT_WATCHED}`);
    });
});

/** A kit that keeps nothing and never moves focus, which the owed check has to fail. */
const stillKit: typeof keepFocus = () => () => {};

/** A kit that sends every landing to the page's main content, past the place a part names. */
const homeKit: typeof keepFocus = (part, _target, options) => keepFocus(part, 'home', options);

/** A kit that gives the inner part the outer part's place, so the outer place wins. */
const outerKit: typeof keepFocus = (part, target, options) =>
    keepFocus(part, part.id === 'inner' ? PLACE.outer : target, options);

/** A kit that gives the part in the closed root the page's main content as its place. */
const shadowHomeKit: typeof keepFocus = (part, target, options) =>
    keepFocus(
        part,
        part.id === 'shadow-part' ? () => part.ownerDocument.getElementById('home') : target,
        options
    );

/** A kit whose every watch throws at the first frame, so a run stops at its first time step. */
const brokenKit: typeof keepFocus = () => {
    const frame = requestAnimationFrame(() => {
        throw new Error('the broken kit threw');
    });
    return () => cancelAnimationFrame(frame);
};

/**
 * A kit that watches the inner part alone and lands on its place the given number of frames after
 * the control it kept is removed.
 */
const lateKit =
    (frames: number): typeof keepFocus =>
    (part, target, options) => {
        if (part.id !== 'inner' || options?.signal?.aborted) return () => {};
        let kept: Element | null = null;
        let frame = 0;
        const onFocus = (event: Event) => {
            kept = event.target as Element;
        };
        const land = (left: number) => {
            frame = 0;
            if (left > 1) frame = requestAnimationFrame(() => land(left - 1));
            else (part.ownerDocument.getElementById(target as string) as HTMLElement).focus();
        };
        const observer = new MutationObserver(() => {
            if (!kept || kept.isConnected || frame) return;
            kept = null;
            frame = requestAnimationFrame(() => land(frames));
        });
        part.addEventListener('focusin', onFocus);
        observer.observe(part, { childList: true, subtree: true });
        return () => {
            part.removeEventListener('focusin', onFocus);
            observer.disconnect();
            cancelAnimationFrame(frame);
        };
    };

/** A kit that moves focus off whatever has it to the outer part's place a while after each step. */
const restlessKit: typeof keepFocus = (part) => {
    if (part.id !== 'outer') return () => {};
    let timer = 0;
    const move = () => {
        const place = part.ownerDocument.getElementById(PLACE.outer);
        if (part.ownerDocument.activeElement !== place) place?.focus();
        timer = window.setTimeout(move, 50);
    };
    timer = window.setTimeout(move, 50);
    return () => window.clearTimeout(timer);
};

/** The words a run of the steps given fails with, under the profile and kit given, else nothing. */
const failureOf = (profile: Profile, steps: Iterable<Step>, kit: typeof keepFocus) =>
    runSteps(profile, steps, kit).then(
        () => '',
        (error: unknown) => wordsOf(error)
    );

/**
 * How many frames after its loss the late kit lands: past the time a landing is given, which the
 * owed check reads at the fourth frame.
 */
const LATE_FRAMES = 6;

/**
 * A control in the part inside the closed root lost while its own place and the outer part's
 * refuse focus.
 */
const SHADOW_HOME = [
    focusOn('shadow-control', 'key'),
    attribute('shadow-place', 'disabled', true),
    attribute('outer-place', 'disabled', true),
    removeOne('shadow-control'),
    settle,
];

// The checks the replay against main held, held now by the owed check and the always-true rules,
// each failing a kit that never lands or lands wrongly.
describe('the owed check and the always-true rules', () => {
    it('fails a run where a kit that never moves leaves an owed loss', async () => {
        const words = await failureOf(
            CHROMIUM,
            [focusOn('inner-a', 'key'), loseFocused('remove', 0), settle],
            stillKit
        );
        expect(
            words.includes("a lost control's move did not land, though inner-place takes focus"),
            `the run failed with: ${words}`
        );
    });

    it('fails a run where a kit that never moves leaves a loss owed as the window comes back', async () => {
        const words = await failureOf(
            CHROMIUM,
            [focusOn('inner-a', 'key'), windowAway, loseFocused('hidden', 0), windowBack, settle],
            stillKit
        );
        expect(
            words.includes("a lost control's move did not land, though inner-place takes focus"),
            `the run failed with: ${words}`
        );
    });

    it('fails a run where design-kit lands somewhere other than the first place the loss owes', async () => {
        const words = await failureOf(
            CHROMIUM,
            [focusOn('inner-a', 'key'), loseFocused('remove', 0), settle],
            homeKit
        );
        expect(
            words.includes('focus landed on home, though inner-place came first'),
            `the run failed with: ${words}`
        );
    });

    it('fails a run where design-kit lands past the time a landing is given', async () => {
        const words = await failureOf(
            CHROMIUM,
            [
                focusOn('inner-a', 'key'),
                loseFocused('remove', 0),
                ...Array.from({ length: LATE_FRAMES }, () => frame),
            ],
            lateKit(LATE_FRAMES)
        );
        expect(
            words.includes("a lost control's move did not land"),
            `the run failed with: ${words}`
        );
    });

    it('fails a run where design-kit moves focus off a control a person focused', async () => {
        const words = await failureOf(CHROMIUM, [focusOn('outside', 'key'), settle], restlessKit);
        expect(
            words.includes('focus moved off outside though the driver did not move it'),
            `the run failed with: ${words}`
        );
    });

    it('fails a run where a kit that never moves leaves an owed loss, an unrelated change following it', async () => {
        const words = await failureOf(
            CHROMIUM,
            [
                focusOn('inner-a', 'key'),
                loseFocused('remove', 0),
                attribute('outside', 'disabled', true),
                settle,
            ],
            stillKit
        );
        expect(
            words.includes("a lost control's move did not land, though inner-place takes focus"),
            `the run failed with: ${words}`
        );
    });

    it('passes a run where the only loss is inert outside the root', async () => {
        const words = await failureOf(
            CHROMIUM,
            [focusOn('open-control', 'key'), attribute('middle', 'inert', true), settle],
            stillKit
        );
        expect(!words, `the run failed with: ${words}`);
    });

    it('marks as run only the steps design-kit under test ran, up to the step that threw', async () => {
        const [steps] = await fc.sample(
            fc.commands(
                [fc.constantFrom(focusOn('inner-a', 'key'), loseFocused('remove', 0), frame)],
                {
                    maxCommands: 12,
                    size: 'max',
                }
            ),
            { seed: 1, numRuns: 1 }
        );
        const all = [...steps!].map(String);
        const threw = all.indexOf(String(frame));
        expect(threw >= 0 && threw < all.length - 1, `the sample was ${all.join(', ')}`);
        const words = await failureOf(CHROMIUM, steps!, brokenKit);
        // As a failure prints them, the steps that ran, and the replay path after them.
        const ran = fc.stringify(steps).split(' /*')[0];
        expect(
            ran === all.slice(0, threw + 1).join(','),
            `the steps marked as run were ${ran}, after a run that failed with: ${words}`
        );
    });
});

describe('kept focus in the order record 48 writes', () => {
    it('leaves out of the order a loss whose part was watched again in the task of the loss', () =>
        runSteps(CHROMIUM, [
            stopWatch('inner', 'abort'),
            focusOn('inner-a', 'key'),
            sameTask(removal('inner-a'), besideAttach('inner'), true),
            settle,
        ]));

    it("fails a run where an outer part's place wins while the inner part's could take focus", async () => {
        const words = await failureOf(
            CHROMIUM,
            [focusOn('inner-a', 'key'), loseFocused('remove', 0), settle],
            outerKit
        );
        expect(
            words.includes('focus landed on outer-place, though inner-place came first'),
            `the run failed with: ${words}`
        );
    });

    it("fails a run that lands on the page's main content for a part in a closed root, whose places refuse focus", async () => {
        const words = await failureOf(FIREFOX_AND_WEBKIT, SHADOW_HOME, shadowHomeKit);
        expect(words.includes('focus landed on home'), `the run failed with: ${words}`);
    });
});

// A script that focuses the place a landing stands in on leaves it where the script put it, since a
// focus event came since the loss.
describe('kept focus on a stand-in a script focused again', () => {
    it('leaves focus on the place it stood in on, which a script focused again', () =>
        runSteps(FIREFOX_AND_WEBKIT, [
            focusOn('shadow-control', 'key'),
            removeOne('shadow-part'),
            settle,
            focusOn('middle-control', 'script'),
            removeOne('middle-control'),
            focusOn('outer-place', 'script'),
            settle,
        ]));

    it("leaves focus on a control in the closed root a script focused, which the page's body sees as the root's host it stood in on", () =>
        runSteps(FIREFOX_AND_WEBKIT, [
            focusOn('shadow-control', 'key'),
            removeOne('shadow-control'),
            settle,
            attribute('shadow-place', 'disabled', true),
            focusOn('closed-control', 'script'),
            settle,
        ]));
});

// The counterexamples the model found on main that the rule holds in jsdom, each replayed as it
// shrank. The others, a part in a closed root, are browser cases in kept-focus.spec.tsx.
describe('kept focus on the cases the model found', () => {
    it("leaves focus a visitor's key put on the place the stand-in held, once the watch that landed there was stopped", () =>
        runSteps(FIREFOX_AND_WEBKIT, [
            focusOn('outer-place', 'key'),
            removeOne('outer-place'),
            settle,
            stopWatch('outer', 'abort'),
            focusOn('middle-control', 'key'),
            removeOne('middle-control'),
            focusOn('home', 'key'),
            settle,
        ]));

    it('lands on the place as the window comes back, for a control a script blurred while the window was away and then hidden', () =>
        runSteps(CHROMIUM, [
            focusOn('outer-control', 'key'),
            windowAway,
            scriptBlur,
            attribute('outer-control', 'hidden', true),
            waitStandIn,
            windowBack,
            settle,
        ]));
});

// The cases the model found at the nightly count while the read was built, each replayed as it
// shrank.
describe('kept focus on the cases the model found at the nightly count', () => {
    it('moves nothing for a control in the closed root beside the part there, which the outer part hears as the host', () =>
        runSteps(CHROMIUM, [
            focusOn('shadow-place', 'key'),
            focusOn('closed-control', 'key'),
            loseFocused('remove', 0),
            settle,
        ]));

    it('moves nothing where a script moved focus off the control before the change that took it, in one task', () =>
        runSteps(CHROMIUM, [
            focusOn('middle-control', 'key'),
            sameTask(removal('middle'), besideFocus('outside'), true),
            loseFocused('remove', 0),
            settle,
        ]));

    it('moves nothing where a script moved focus to a place no running part holds before the change that took the control, in one task', () =>
        runSteps(CHROMIUM, [
            stopWatch('outer', 'abort'),
            focusOn('inner-place', 'key'),
            sameTask(loseFocusedChange('remove', 1), besideFocus('outer-place'), true),
            waitStandIn,
        ]));

    it('lands on the place of a part in a closed root watched again with focus inside it', () =>
        runSteps(CHROMIUM, [
            stopWatch('shadow-part', 'abort'),
            focusOn('shadow-control', 'key'),
            attach('shadow-part'),
            loseFocused('remove', 0),
            waitStandIn,
        ]));

    it('lands on the place of a part in a closed root after a part outside the root was watched again', () =>
        runSteps(CHROMIUM, [
            stopWatch('inner', 'abort'),
            focusOn('shadow-control', 'key'),
            attach('inner'),
            loseFocused('remove', 0),
            settle,
        ]));

    it("lands on the inner part's place for a later loss, where a focus stopped an earlier read whose places were gone", () =>
        runSteps(FIREFOX_AND_WEBKIT, [
            sameTask(removal('outer-place'), besideStop('middle', 'abort'), false),
            focusOn('outer-control', 'key'),
            loseFocused('remove', 0),
            focusOn('unwatched-control', 'key'),
            sameTask(loseFocusedChange('remove', 1), besideAttach('middle'), false),
            settle,
        ]));
});

describe('kept focus on the cases the model found at the nightly count, which the model reads', () => {
    it("lands on the outer part's place where the middle watch stopped in the task of the loss and started again", () =>
        runSteps(CHROMIUM, [
            focusOn('inner-place', 'key'),
            sameTask(loseFocusedChange('remove', 0), besideStop('middle', 'abort'), false),
            attach('middle'),
            settle,
        ]));

    it('lands on the place of a part in a closed root after the part around its host was watched again', () =>
        runSteps(CHROMIUM, [
            stopWatch('outer', 'abort'),
            focusOn('shadow-place', 'key'),
            attach('outer'),
            loseFocused('remove', 0),
            waitStandIn,
        ]));

    it('moves nothing as the outer part goes after the control in an unwatched closed root was removed, in a profile that fires focusout then', () =>
        runSteps(CHROMIUM, [
            focusOn('unwatched-control', 'key'),
            loseFocused('remove', 0),
            removeOne('outer'),
            waitStandIn,
        ]));

    it('moves nothing for a part in a closed root a script focused while the window was away, unheard, then hidden', () =>
        runSteps(CHROMIUM, [
            windowAway,
            sameTask(toggle('inner-a', 'hidden', true), besideStop('inner', 'abort'), false),
            focusOn('shadow-place', 'script'),
            attach('inner'),
            attribute('shadow-part', 'hidden', true),
            windowBack,
            settle,
        ]));
});

describe('kept focus where a part is watched in the task of a loss', () => {
    it.for(['inner', 'middle', 'outer'] as const)(
        'moves focus once for a control hidden as %s is watched in the same task, landing on the main content, then removed during the stand-in',
        (part) =>
            runSteps(CHROMIUM, [
                removeOne('inner-place'),
                removeOne('middle-place'),
                removeOne('outer-place'),
                stopWatch(part, 'abort'),
                focusOn('inner-a', 'key'),
                sameTask(toggle('inner-a', 'hidden', true), besideAttach(part), false),
                settle,
                removeOne('inner-a'),
                waitStandIn,
            ])
    );
});

describe('the cost of a run', () => {
    // Plays at least enough runs that the Ranges they leave outnumber them where nothing frees
    // them, then on until the run just played is the first after a collection, so the count holds
    // one run's Ranges wherever the worker's runs stood. It counts them in the task of a change to
    // the body, which keeps alive every one jsdom holds.
    const runs = 200;
    it(
        'leaves fewer Ranges alive than it made runs, so a run costs no more for the runs before it',
        { timeout: 10_000 + (runs + COLLECT_EVERY) * 15 },
        async () => {
            let played = 0;
            while (played < runs || started % COLLECT_EVERY !== 1) {
                await runOnce(CHROMIUM, seedOf(played), false);
                played += 1;
            }
            document.body.append(document.createElement('div'));
            document.body.lastElementChild!.remove();
            const alive = queryObjects(Range, { format: 'count' });
            expect(alive < runs, `${alive} Ranges alive after ${played} runs`);
        }
    );
});
