// @vitest-environment jsdom
import fc from 'fast-check';
import { afterAll, afterEach, beforeAll, describe, it, vi } from 'vitest';

import { keepFocus } from './kept.js';

/*
 * Kept focus against a small model of where focus truly is, driven by random runs of focus changes
 * on one fixed page and checked after every step. jsdom stands in for the browser, with what it
 * leaves out added by the driver: focus refused to an element hidden, inert or disabled through
 * every shadow host around it, focus dropped from a control that stops holding it, as the browser
 * does at its next frame, and the window going away and coming back. The engines differ in two ways
 * the kit reads, so each profile sets them as flags: Chromium fires no focus events for a script's
 * moves while the window is away, and Chromium alone fires `focusout` as a focused control is
 * removed. A run is fixed by its seed. A failure prints the seed, the path and the shrunk commands
 * with their replay path, which `KEPT_MODEL_SEED`, `KEPT_MODEL_PATH` and `KEPT_MODEL_REPLAY` take
 * to run that case again, and `KEPT_MODEL_RUNS` sets how many runs each profile makes.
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
 * through every host, made inert inside its own root, or disabled. An `inert` set outside the node's
 * root lets the control go without a move, as record 48 writes as a limit.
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
    /** Where focus truly is, read from the page down into both shadow roots, or null on the body. */
    readonly deep: () => Element | null;
    away: boolean;
    /** Whether the kit heard the focus move that put focus where it is. */
    heard: boolean;
    /** The node each running watch keeps, as the reference has the innermost part keep it. */
    keepers: Map<Part, Element>;
    dues: Due[];
    /** The kit's focus moves in the current run of time steps, with where each landed. */
    moves: Element[];
    /** Whether the steps since the last driver step only let time pass. */
    timeRun: boolean;
    /** Where focus was as the current run of time steps began. */
    timeFrom: Element | null;
    /** Where focus was at the last focus event the driver heard, so one move counts once. */
    seen: Element | null;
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

/** Lets every microtask the kit queues run, the observer's deliveries and `focusout`'s among them. */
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
    // The browser refuses focus to an element hidden or inert through a shadow host, which jsdom
    // does not read.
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
        dues: [],
        moves: [],
        timeRun: false,
        timeFrom: null,
        seen: null,
    };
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
                if (real.timeRun && now && now !== real.seen) real.moves.push(now);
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

/** Throws where the model and the page disagree, so the run shrinks to the steps that show it. */
const expect = (held: boolean, what: string) => {
    if (!held) throw new Error(what);
};

/** Reads focus after a step the driver took, so the model follows where it truly is. */
const followFocus = (real: Real, before: Element | null) => {
    const now = real.deep();
    if (now === before) return;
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
const change = async (real: Real, act: () => void) => {
    const control = real.deep();
    const by = control ? holding(real, control) : new Set<Part>();
    const chains = chainsOf(real);
    for (const due of real.dues) due.disturbed = true;
    act();
    await settled();
    if (control && by.size && !canHold(control)) {
        const owed = owedFrom(chains);
        real.dues.push({ at: performance.now(), by, ...(owed ? { owed } : {}), disturbed: false });
    }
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

/** Checks the move the kit made while time passed, and what the model reads from it. */
const checkMove = (real: Real, to: Element) => {
    expect(real.moves.length === 1, `focus moved ${real.moves.length} times for one change`);
    expect(
        real.timeFrom === null,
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
        real.dues.some(({ by }) => [...by].some((part) => running(real, part))),
        `focus moved to ${to.id} with no loss of a control that had focus`
    );
    real.dues = [];
    real.heard = !(real.away && real.profile.silentAway);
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
        public label: string,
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

const attribute = (name: (typeof ELEMENTS)[number], attr: Attribute, on: boolean) =>
    new Command(
        `${on ? 'set' : 'clear'} ${attr} on ${name}`,
        async (real) => {
            driverStep(real);
            await change(real, () => real.element(name).toggleAttribute(attr, on));
        },
        (real) => real.element(name).hasAttribute(attr) !== on
    );

/**
 * Takes away the focused control, or the element the given number of steps out from it, short of
 * the main content, so a run often loses a control that has focus. A control is disabled itself,
 * since `disabled` on an element around it does nothing. It names what it took once it has run.
 */
const loseFocused = (how: 'remove' | Attribute, out: number) => {
    const command = new Command(
        `${how === 'remove' ? 'remove' : `set ${how} on`} the focused control or ${out} out`,
        async (real) => {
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
            command.label = `${how === 'remove' ? 'remove' : `set ${how} on`} ${element.id}`;
            if (how === 'remove') await removeElement(real, element);
            else await change(real, () => element.toggleAttribute(how, true));
        }
    );
    return command;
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
            if (real.heard) real.keepers = keepersOf(real, real.deep());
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
            real.keepers.delete(part);
            for (const due of real.dues) due.disturbed = true;
            await settled();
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

describe('kept focus against a model of random focus changes', () => {
    it.each(PROFILES)('holds every invariant under the $name profile', async (profile) => {
        await fc.assert(
            fc.asyncProperty(
                fc.commands(commands, {
                    maxCommands: 40,
                    size: 'max',
                    ...(REPLAY ? { replayPath: REPLAY } : {}),
                }),
                async (steps) => {
                    // Only what the kit asks of the clock, since jsdom's focus sets immediates of its
                    // own that a count of the kit's timers would take for a leak.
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
                    }
                }
            ),
            { seed: SEED, numRuns: RUNS, ...(PATH ? { path: PATH } : {}) }
        );
    });
});
