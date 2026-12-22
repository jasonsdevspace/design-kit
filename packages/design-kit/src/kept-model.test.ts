// @vitest-environment jsdom
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { queryObjects } from 'node:v8';

import fc from 'fast-check';
import { afterAll, afterEach, beforeAll, describe, it, vi } from 'vitest';

import { handBack } from './focus.js';
import { keepFocus } from './kept.js';
import { type Asked, askedNow, freeFor } from './request.js';

/*
 * Kept focus against a small model of where focus truly is, driven by random runs of focus changes
 * on one fixed page and checked after every step. jsdom stands in for the browser, with what it
 * leaves out added by the driver: focus refused to an element inside an inert one, focus dropped
 * from a control that stops holding it, as the browser does at its next frame, and the window going
 * away and coming back. The engines differ in two ways the kit reads, so each profile sets them as
 * flags: Chromium fires no focus events for a script's moves while the window is away, and Chromium
 * alone fires `focusout` as a focused control is removed. Each run is one command list from its
 * own seed, read from `KEPT_MODEL_SEED` and the run's index, and `KEPT_MODEL_RUNS` sets how many
 * runs each profile makes. A failure not on the known list is shrunk and printed as the values of
 * `KEPT_MODEL_SEED`, `KEPT_MODEL_RUNS`, `KEPT_MODEL_PATH` and `KEPT_MODEL_REPLAY` that run it
 * again, with its commands and its error.
 *
 * Each run first plays its command list against main's `kept.ts`, read from git at
 * `KEPT_MODEL_MAIN`, `origin/main` unless set, with the model's checks noting each rule it breaks
 * and throwing nothing, then against the kit under test, held to every rule main kept in the same
 * step and, once the two runs split, to every rule, each on a fresh page and on the same clock, and
 * each notes a trace: where focus was before and after every step, and every landing in it with the
 * losses it answered. The two traces are compared step by step while both steps began with focus in
 * the same place. Where main's landing in a step answered a loss no written limit on the list below
 * names, the kit under test has to land on the same place in the same step. Where main moved
 * nothing, the kit may land only where the model's order takes it or a written limit names every
 * loss it answered. Where the kit under test's `kept.ts` is main's word for word, as on main once a
 * branch merges, a rule main breaks excuses nothing, so a run against itself is held to the model
 * alone. Run `git fetch origin main` first on a machine of your own, since a stale `origin/main` is
 * a stale baseline.
 */

/** The seed `test:run` holds, so the run that blocks is the same on every machine. */
const SEED = Number(process.env['KEPT_MODEL_SEED'] ?? 1349);

/** Runs for each engine profile, bounded so the file stays within a unit test's time. */
const RUNS = Number(process.env['KEPT_MODEL_RUNS'] ?? 300);

/** The path fast-check prints with a failure, which replays that one run and its shrinking. */
const PATH = process.env['KEPT_MODEL_PATH'];

/** The commands' own replay path, printed beside them, which `fc.commands` needs with the path. */
const REPLAY = process.env['KEPT_MODEL_REPLAY'];

/**
 * The failures the kit still has, each by the words its check throws. A random run that fails for
 * one of these is counted and named, and any other failure fails its test. It is empty, so a random
 * run tolerates no failure.
 */
const KNOWN: readonly string[] = [];

/** This file's folder, the package's sources. */
const HERE = dirname(fileURLToPath(import.meta.url));

/** The git ref whose `kept.ts` each run is played against first. */
const MAIN = process.env['KEPT_MODEL_MAIN'] ?? 'origin/main';

/**
 * The release whose `kept.ts` breaks rules the model holds, which the tests that need a kit known
 * to break them play, so they hold whatever main runs, after this record's code merges too.
 */
const PINNED = 'design-kit-v0.9.17';

/** Record 48, which writes the limits of kept focus as main has it. */
const RECORD_48 =
    '0048-focus-a-part-loses-goes-to-the-pages-nearest-place-and-stands-in-until-the-visitors-next-press.md';

/** Record 52, which writes the one landing rule every landing follows. */
const RECORD_52 =
    '0052-one-record-per-document-keeps-the-focused-control-read-again-from-where-focus-is-at-every-check.md';

/**
 * The written limits under which main may land where the kit under test moves nothing, each with
 * the record that writes it and the words there that name the case. A landing of main's is owed
 * where some loss it answered has none of these, each read from the page, the window and the
 * driver's own steps. A test below holds that each record still says its words.
 */
const LIMITS = {
    'inert outside the root': {
        record: RECORD_48,
        says: 'An `inert` set outside the shadow root the control is in lets the control go without moving focus.',
    },
    'closed root read as its host': {
        record: RECORD_48,
        says: 'A closed root the kit never held still reads as its host, which stands for the control, so where focus is inside a closed root nested in the part where no watched part sits or has sat, a removal inside it, or one of the three attributes set inside it, is not seen.',
    },
    'stopped in the same task': {
        record: RECORD_48,
        says: 'Once the page stops the watch, by its function or its signal, nothing moves for the part, even where the page took it away just before.',
    },
    'stopped before focus lands': {
        record: RECORD_52,
        says: 'A stop in that task, or before focus lands, moves nothing, even where a part around it whose watch still runs sees its own node lost',
    },
    'watched again before focus lands': {
        record: RECORD_52,
        says: 'then the target and fallbacks of each watched part around it outward, counting those still running as focus lands',
    },
    'unheard while the window is away': {
        record: RECORD_48,
        says: 'A script that moves focus off the control while the window lacks focus fires no `focusout` in Chromium, as a probe under the real window blur showed, so the control stays kept while the window is away and is let go as it comes back.',
    },
} as const;

type Limit = keyof typeof LIMITS;

/**
 * What the page said of one loss of a control that had focus inside a part whose watch runs after
 * the change, read as the change ran, from the page, the window and the driver's own steps and
 * never from what the model has the watches keep, so a model bent to match a kit cannot excuse a
 * loss.
 */
type LossFacts = {
    /** When the change ran. */
    readonly at: number;
    /** Whether the kit heard the focus move that put focus on the control. */
    readonly heard: boolean;
    /**
     * Whether the control sat in a closed root where no running watched part around it sat, read
     * before the change, with the root's host still able to hold focus after it.
     */
    readonly closedRootUnwatched: boolean;
    /**
     * Whether the innermost part around the control whose watch ran before the change no longer
     * runs after it, read from the page and the watches the driver stopped.
     */
    readonly keeperStopped: boolean;
    /** That innermost part, where one ran. */
    readonly keeper: Part | undefined;
    /**
     * Whether that part's watch no longer ran as the landing that answered the loss landed, read
     * from the watches the driver stopped, and false until a landing answers the loss.
     */
    readonly keeperStoppedBeforeLanding: boolean;
    /** The parts around the control whose watches ran before the change. */
    readonly around: readonly Part[];
    /** The change's place in the order of the driver's watch starts and changes. */
    readonly order: number;
    /**
     * Whether a part around the control had its watch stopped and started again between the change
     * and the landing that answered the loss, and false until a landing answers it.
     */
    readonly watchedAgain: boolean;
    /** Whether only an `inert` outside the control's own root keeps it from focus. */
    readonly inertOutsideOnly: boolean;
};

/**
 * A move of focus the kit made while time passed: the place it landed on, when, and the losses it
 * answered, those since the last landing or since a move took focus off the body.
 */
type Landing = {
    readonly place: string;
    readonly at: number;
    readonly answers: readonly LossFacts[];
    /**
     * Whether the model's order took it: the first place that takes focus for a loss the model
     * recorded, even one a later step marked disturbed.
     */
    ordered: boolean;
};

/** One step of a run: where focus was before and after it, and the landings in it. */
type TraceStep = {
    readonly label: string;
    /** Whether the step only lets time pass. */
    readonly time: boolean;
    readonly startAt: number;
    readonly endAt: number;
    readonly from: string | null;
    readonly to: string | null;
    readonly landings: readonly Landing[];
};

type Trace = readonly TraceStep[];

/** What main's run of the same steps gives the run under test: its trace and the rules it broke. */
type Against = { readonly trace: Trace; readonly broke: readonly string[] };

/**
 * Whether main broke the rule given in the same step of its run while every step of the run under
 * test so far, the current one included, began with focus where main's did, which is as far as
 * `compare` walks. Once the two runs split, the run under test is held to the model alone.
 */
const excuses = (main: Against | null, kit: Trace, from: string | null, broke: string): boolean =>
    !!main?.broke.includes(broke) &&
    main.trace[kit.length]?.from === from &&
    kit.every((step, index) => main.trace[index]?.from === step.from);

/** Where the run under test first parts from a landing of main's it owes. */
type Mismatch = { readonly step: number; readonly label: string; readonly words: string };

/** The written limits that name a loss, from its facts alone. */
const limitsOf = (facts: LossFacts): Limit[] =>
    (
        [
            [!facts.heard, 'unheard while the window is away'],
            [facts.closedRootUnwatched, 'closed root read as its host'],
            [facts.keeperStopped, 'stopped in the same task'],
            [facts.keeperStoppedBeforeLanding, 'stopped before focus lands'],
            [facts.watchedAgain, 'watched again before focus lands'],
            [facts.inertOutsideOnly, 'inert outside the root'],
        ] as const
    )
        .filter(([holds]) => holds)
        .map(([, limit]) => limit);

/**
 * Whether no written limit names a landing: it answered no loss, or some loss it answered has no
 * limit, so a kit that makes it where main moved nothing moves focus no limit covers.
 */
const unnamed = (landing: Landing): boolean =>
    !landing.answers.length || landing.answers.some((facts) => !limitsOf(facts).length);

/** Whether a landing is owed: some loss it answered has no written limit that names it. */
const owed = (landing: Landing): boolean =>
    landing.answers.some((facts) => !limitsOf(facts).length);

/**
 * Holds the trace of the run under test to main's, step by step over the shorter of the two.
 * Where the two steps began with focus in different places, the pages differ, and nothing after
 * is compared. A step where main broke a rule is held to the model alone, as no worse than main
 * has it. Elsewhere, where main moved nothing in the step, the kit may land only where the model's
 * order took its landing for a loss the model recorded, or a written limit names it, and where
 * main made an owed landing, the kit has to land on the same place in the same step. Where the two
 * steps ended with focus in different places, nothing after is compared either.
 */
const compare = (main: Trace, kit: Trace, broke: readonly string[] = []): Mismatch | null => {
    for (let index = 0; index < Math.min(main.length, kit.length); index += 1) {
        const ours = main[index]!;
        const theirs = kit[index]!;
        if (ours.from !== theirs.from) return null;
        // A step where main broke a rule holds the kit to none of main's moves in it, since the
        // model alone holds it there.
        if (broke.some((one) => one.startsWith(`${index}: `))) {
            if (ours.to !== theirs.to) return null;
            continue;
        }
        const stray = ours.landings.length
            ? undefined
            : theirs.landings.find((landing) => !landing.ordered && unnamed(landing));
        if (stray)
            return {
                step: index + 1,
                label: ours.label,
                words: `this kit landed on ${stray.place} where main moved nothing`,
            };
        const due = ours.landings.find(owed);
        if (!due) {
            if (ours.to !== theirs.to) return null;
            continue;
        }
        if (theirs.landings.some(({ place }) => place === due.place)) continue;
        const words = theirs.landings[0]
            ? `this kit landed on ${theirs.landings[0].place} where main landed on ${due.place}`
            : `main landed on ${due.place}, this kit moved nothing`;
        return { step: index + 1, label: ours.label, words };
    }
    return null;
};

/**
 * How long a landing may take after the loss that asks it, two frames and a task, with room, which
 * both runs are given once more after their last step.
 */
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
     * Whether a watch was attached in the task of the loss, which the records do not say lands for
     * it, so neither the owed move nor its order is checked, and the replay against main alone
     * holds it.
     */
    readonly attached?: true;
    /**
     * Where the kit never heard focus reach the control, which a script focused while the window
     * was away in an engine that fires nothing then, the running watches around the parts that
     * kept the control it last heard focus on. Record 48 writes that the kit may land for that
     * control's loss then, so the order takes the first place of either.
     */
    readonly heardBy?: ReadonlySet<Part>;
    /**
     * The part around the control whose watch the page stopped in the task of the change, by its
     * function, or by its signal before the change, which the kit may skip once the page watches it
     * again before focus lands, as record 48 writes as a limit.
     */
    readonly skips?: ReadonlySet<Part>;
};

/** The page, the watches and what the model reads of them. */
type Real = {
    readonly profile: Profile;
    /** The `keepFocus` the run watches with: the kit under test's, or main's. */
    readonly kit: typeof keepFocus;
    /**
     * Whether this is the run against main, whose checks note what they refuse and throw nothing,
     * since main is held to nothing and only read.
     */
    readonly replay: boolean;
    /** The rules the run broke, each by the step it broke in and the words of its check. */
    readonly broke: string[];
    /**
     * Main's run of the same steps, whose rule breaks the run under test is not held to while the
     * two runs still begin each step with focus in the same place.
     */
    readonly main: Against | null;
    /** Where focus was as the current step began. */
    from: string | null;
    /** The steps played so far, with where focus was and every landing in each. */
    readonly trace: TraceStep[];
    /** The landings in the current step. */
    landings: Landing[];
    /**
     * The losses no landing has answered, kept until a landing answers them or a move takes focus
     * off the body.
     */
    losses: LossFacts[];
    /**
     * The control a script focused unheard while the window is away, kept once an attribute on the
     * line of the control the kit keeps stopped it holding focus, with the running watches around it.
     */
    blurredUnheard: { readonly node: Element; readonly by: ReadonlySet<Part> } | null;
    /**
     * The host of a closed root no running watch's part sits in, which the kit still keeps after the
     * control focus was on inside it was taken away unheard, with the running watches around it, as
     * record 48 writes as a limit.
     */
    hostKept: { readonly host: Element; readonly by: ReadonlySet<Part> } | null;
    readonly element: (name: Name) => Element;
    readonly part: (name: Part) => Element;
    readonly roots: readonly ShadowRoot[];
    /** Where each element first sat: its parent and the elements after it there. */
    readonly origins: ReadonlyMap<
        string,
        { readonly parent: Node; readonly after: readonly string[] }
    >;
    /** Each running watch, with its place in the order of the driver's starts and changes. */
    readonly stops: Map<
        Part,
        { readonly abort: AbortController; readonly stop: () => void; readonly order: number }
    >;
    /** Where focus truly is, read from the page down into every shadow root, else null. */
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

beforeAll(async () => {
    // Main's copy loads before the count of listeners starts, since its modules add a listener of
    // their own as they load, which stays for the page's life and is no watch's.
    mainKit = await loadMain();
    pinnedKit = (await loadKit(PINNED)).kit;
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
const pageFor = (
    profile: Profile,
    kit: typeof keepFocus,
    replay: boolean,
    main: Against | null
): Real => {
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
        replay,
        broke: [],
        main,
        from: null,
        trace: [],
        landings: [],
        losses: [],
        hostKept: null,
        blurredUnheard: null,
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
        heard: true,
        keepers: new Map(),
        dues: [],
        moves: [],
        timeRun: false,
        timeFrom: null,
        seen: null,
        movedAt: 0,
        standing: null,
        trail: [],
    };
    // jsdom's document always has focus, so the driver answers from its own window.
    document.hasFocus = () => !real.away;
    return real;
};

/**
 * The driver's own listeners, kept apart from the kit's: one that notes each move focus makes while
 * time passes, as a landing in the step's trace too, and one that holds back every focus event of
 * an element while the window is away, in the Chromium profile. Both sit on each shadow root as
 * well as the window, since jsdom delivers a focus event inside a shadow root to listeners there
 * that a stop at the window does not hold back, and a move within the root reaches no listener
 * outside it.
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
                    real.landings.push({
                        place: now.id,
                        at: performance.now(),
                        ordered: false,
                        answers: real.losses.map((facts) => ({
                            ...facts,
                            keeperStoppedBeforeLanding:
                                !!facts.keeper && !running(real, facts.keeper),
                            watchedAgain: facts.around.some(
                                (part) => (real.stops.get(part)?.order ?? 0) > facts.order
                            ),
                        })),
                    });
                    real.losses = [];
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

/**
 * The closed shadow root a node sits in where no watched part ever sits in it, the unwatched
 * host's, which the kit never holds, else null. The other closed root holds a watched part from
 * the start of every run, so the kit holds it from then on, even once the part is taken away.
 */
const unheldRootOf = (node: Node): ShadowRoot | null => {
    const root = closedRootOf(node);
    return root?.host.id === 'unwatched-host' ? root : null;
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
 * what each step that picks its element as it runs took. The run against main throws nothing and
 * notes each rule it breaks, by its step and its words, and the kit under test is held to no rule
 * main breaks in the same step while every step so far began with focus where main's did, as no
 * worse than main has it.
 */
const expect = (held: boolean, what: string) => {
    if (held) return;
    const broke = current && `${current.trace.length}: ${what}`;
    if (current?.replay) current.broke.push(broke!);
    if (current?.replay || (current && excuses(current.main, current.trace, current.from, broke!)))
        return;
    const trail = current?.trail.length ? ` (took ${current.trail.join(', ')})` : '';
    throw new Error(`${what}${trail}`);
};

/** Reads focus after a step the driver took, so the model follows where it truly is. */
const followFocus = (real: Real, before: Element | null) => {
    const now = real.deep();
    if (now === before) return;
    real.heard = !(real.away && real.profile.silentAway);
    if (real.heard) real.keepers = keepersOf(real, now);
    if (now) for (const due of real.dues) due.disturbed = true;
    if (now) real.losses = [];
    if (now) real.hostKept = null;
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
 * A keeper, its node, the running watches around its part and whether its part is in the page's
 * own root.
 */
type Chain = {
    readonly keeper: Part;
    readonly node: Element;
    readonly parts: ReadonlySet<Part>;
    readonly main: boolean;
};

/** Each keeper's chain, read while its part is on the page, before a change. */
const chainsOf = (real: Real): Chain[] =>
    real.heard
        ? [...real.keepers].map(([part, node]) => ({
              keeper: part,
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

/** Whether an element or one around it, out through every shadow root, has the attribute. */
const onPath = (element: Element, attr: string): boolean => {
    for (let at: Node | null = element; at; at = outward(at))
        if (at.nodeType === 1 && (at as Element).hasAttribute(attr)) return true;
    return false;
};

/**
 * Whether only an `inert` outside the control's own root keeps it from focus, as record 48 writes
 * it: the control on the page, not disabled, with no `hidden` on it or any host around it and no
 * `inert` in its own root, and an `inert` element on its line out through the hosts. A closed root
 * the kit never held reads as its host, as record 48 writes too, so the host of each closed root
 * on the line that no watched part ever sat in is held to the same, with no `inert` in the host's
 * own root. A closed root a watched part sits in is held, and an `inert` outside it is outside.
 */
const inertOutside = (control: Element): boolean => {
    if (!control.isConnected || control.matches(':disabled') || onPath(control, 'hidden'))
        return false;
    for (let at: Element | undefined = control; at; at = unheldRootOf(at)?.host)
        if (at.closest('[inert]')) return false;
    return onPath(control, 'inert');
};

/** What a loss's facts need from the page and the window before a change. */
type Ahead = {
    readonly at: number;
    readonly heard: boolean;
    /** The closed root the control sat in, read before a removal takes it out of the root. */
    readonly root: ShadowRoot | null;
    /** Whether a running watched part around the control sat in that root. */
    readonly watchedIn: boolean;
    /** The innermost part around the control whose watch runs, through every shadow root. */
    readonly keeper: Part | undefined;
    /** The parts around the control whose watches run. */
    readonly around: readonly Part[];
    /** The change's place in the order of the driver's watch starts and changes. */
    readonly order: number;
};

/** Reads what a loss's facts need before a change. */
const aheadOf = (real: Real, control: Element): Ahead => {
    const root = closedRootOf(control);
    return {
        at: performance.now(),
        heard: real.heard,
        root,
        watchedIn:
            !!root &&
            PARTS.some(
                (part) =>
                    running(real, part) &&
                    real.part(part).getRootNode() === root &&
                    around(real.part(part), control)
            ),
        keeper: innermost(real, control),
        around: [...holding(real, control)],
        order: (order += 1),
    };
};

/** A loss's facts, from what was read before the change and the page after it. */
const factsOf = (real: Real, control: Element, ahead: Ahead): LossFacts => ({
    at: ahead.at,
    heard: ahead.heard,
    closedRootUnwatched: !!ahead.root && !ahead.watchedIn && canHold(ahead.root.host),
    keeperStopped: !!ahead.keeper && !running(real, ahead.keeper),
    keeper: ahead.keeper,
    keeperStoppedBeforeLanding: false,
    around: ahead.around,
    order: ahead.order,
    watchedAgain: false,
    inertOutsideOnly: inertOutside(control),
});

/**
 * The running watches any of which may land for a loss: none of those around a watch stopped in
 * the task that kept the control, and those attached in it among the rest.
 */
const lossBy = (
    holders: ReadonlySet<Part>,
    chains: readonly Chain[],
    kept: readonly Chain[],
    attached: readonly Part[]
): Set<Part> =>
    kept.length < chains.length
        ? new Set(kept.flatMap(({ parts }) => [...parts]))
        : new Set([...holders, ...attached]);

/** Records a loss the model owes a move for, from the chains of the keepers still running. */
const pushDue = (
    real: Real,
    by: Set<Part>,
    kept: readonly Chain[],
    {
        attached,
        heardBy,
        skips,
    }: {
        readonly attached: boolean;
        readonly heardBy?: ReadonlySet<Part>;
        readonly skips?: ReadonlySet<Part> | undefined;
    }
) => {
    const owed = owedFrom(kept);
    real.dues.push({
        at: performance.now(),
        by,
        ...(owed ? { owed } : {}),
        disturbed: attached,
        ...(attached ? { attached } : {}),
        ...(heardBy?.size ? { heardBy } : {}),
        ...(skips ? { skips } : {}),
    });
};

/**
 * Records the due a loss brings, once the control can no longer hold focus. A stop of the keeper in
 * the task of the change moves nothing, even where an outer part still running sees its own node
 * lost, as record 52's rule has it. Of two losses before one lands, the loss of the control that
 * had focus last decides, so a due from an earlier change no longer ranks. Where the kit did not
 * hear focus reach this control, as record 48 writes for a script's move while the window is away,
 * it still keeps the earlier one, so that loss may land too.
 */
const oweFor = (
    real: Real,
    ahead: Ahead,
    {
        by,
        kept,
        attached,
        earlier,
        heardBy,
        skips,
    }: {
        readonly by: Set<Part>;
        readonly kept: readonly Chain[];
        readonly attached: boolean;
        readonly earlier: ReadonlySet<Due>;
        /** The running watches around the parts that kept the control the kit last heard. */
        readonly heardBy: ReadonlySet<Part>;
        readonly skips: ReadonlySet<Part> | undefined;
    }
) => {
    if (ahead.keeper && !running(real, ahead.keeper)) return;
    if (ahead.heard) real.dues = real.dues.filter((due) => !earlier.has(due));
    pushDue(real, by, kept, { attached, ...(ahead.heard ? {} : { heardBy }), skips });
};

/** A watch the page stops in the task of a change: its part, how, and whether before the change. */
type StopInTask = {
    readonly part: Part;
    readonly how: 'abort' | 'function';
    readonly first: boolean;
};

/**
 * The part around the control that the kit may skip once the page watches it again before focus
 * lands, as record 48 writes as a limit: one other than the keeper whose watch the page stopped in
 * the task of the change, by its function, or by its signal before the change, since the look then
 * reads the chain with that watch stopped. A stop by the signal after the change runs a microtask
 * after the observer delivers it, so that part is counted.
 */
const skipsOf = (ahead: Ahead, stop: StopInTask | undefined): ReadonlySet<Part> | undefined =>
    stop &&
    stop.part !== ahead.keeper &&
    ahead.around.includes(stop.part) &&
    (stop.how === 'function' || stop.first)
        ? new Set([stop.part])
        : undefined;

/**
 * Lets the kit land for a control in a watched part inside a closed root, made inert only outside
 * that root, where the page stops the keeper's watch by its signal after the change in the same
 * task, on the places of the running watches that see the root's host lost, as record 48 writes as
 * a limit: the signal stops the watch a microtask after the observer delivers the change, and the
 * keeper reads its control as able to hold focus, so the landing starts from the outer part.
 */
const inertThenStop = (
    real: Real,
    control: Element | null,
    ahead: Ahead | null,
    stop: StopInTask | undefined
) => {
    if (!control || !ahead?.keeper || !stop || stop.first || stop.how !== 'abort') return;
    if (stop.part !== ahead.keeper || !inertOutside(control)) return;
    const by = new Set(
        [...holding(real, control)].filter((part) => lostForKit(seenBy(real, control, part)))
    );
    if (by.size) real.dues.push({ at: performance.now(), by, disturbed: false });
};

/**
 * Runs a change to the page and records the loss it brings: a due wherever the control that truly
 * had focus can no longer hold it inside a running watch, owing a move wherever a watch that keeps
 * it, by the reference, sees it lost. A change may share its task with a second step, which the
 * act runs too. A watch stopped in that task moves nothing for the control it kept, even where the
 * page took it away just before, as record 48 has it, nor does a watch around it. A watch attached
 * in that task may land for the loss, and the model leaves that loss unchecked, since the records
 * do not say whether it lands, so the replay against main alone holds it. Apart from the model, it
 * notes the loss's facts wherever a part around the control runs after the change, for the
 * landing that answers it.
 */
const change = async (
    real: Real,
    act: () => void,
    attached = false,
    on?: Element,
    stop?: StopInTask
) => {
    const earlier = new Set(real.dues);
    const control = real.deep();
    const holders = control ? holding(real, control) : new Set<Part>();
    const chains = chainsOf(real);
    const ahead = control && aheadOf(real, control);
    const aroundIt = control ? PARTS.filter((part) => around(real.part(part), control)) : [];
    const unheard = unheardKept(real);
    for (const due of real.dues) due.disturbed = true;
    act();
    await settled();
    unheardLoss(real, unheard);
    keepBlurred(real, control, on);
    keptBlurred(real);
    const kept = chains.filter(({ keeper }) => running(real, keeper));
    const after = aroundIt.filter((part) => running(real, part));
    const by = lossBy(holders, chains, kept, attached ? after : []);
    hostLost(real, control);
    keepHost(real, control, ahead, holders);
    inertThenStop(real, control, ahead, stop);
    if (control && ahead && by.size && !canHold(control))
        oweFor(real, ahead, {
            by,
            kept,
            attached,
            earlier,
            skips: skipsOf(ahead, stop),
            // Only a control the change took away, as record 48's limit writes, so one that stays
            // on the page adds nothing to the order.
            heardBy: new Set(
                unheard
                    .filter(({ node }) => lostForKit(node))
                    .flatMap((one) => [...one.by].filter((part) => running(real, part)))
            ),
        });
    if (control && ahead && after.length && !canHold(control))
        real.losses.push(factsOf(real, control, ahead));
    await fixup(real);
    followFocus(real, control);
};

/**
 * The controls the kit still keeps from the last focus it heard, while the window is away in an
 * engine that fires nothing for a script's move then, each with the running watches around its
 * part, read before a change.
 */
const unheardKept = (real: Real) =>
    real.profile.silentAway && real.away && !real.heard
        ? [...real.keepers].map(([part, node]) => ({ node, by: holding(real, real.part(part)) }))
        : [];

/**
 * Lets the kit land for a control it still keeps from the last focus it heard, once a change takes
 * that control away with nothing focused after it, since the kit cannot tell it from the same change
 * to a focused control, as record 48 writes. Where a script's focus on another element went
 * unheard, the kit sees the control had lost focus first, so nothing moves.
 */
const unheardLoss = (real: Real, kept: ReturnType<typeof unheardKept>) => {
    if (real.deep()) return;
    const lost = kept.filter(({ node, by }) => lostForKit(node) && by.size);
    const by = new Set(lost.flatMap((one) => [...one.by]));
    if (by.size) real.dues.push({ at: performance.now(), by, disturbed: false });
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
    real.dues.push({ at: performance.now(), by: kept.by, disturbed: false });
    real.blurredUnheard = null;
};

/**
 * Notes that the kit keeps a closed root's host once the control focus was on inside it is taken
 * away unheard, where no running watch's part sits in the root and the host can still hold focus,
 * as record 48 writes: a closed root the kit never held reads as its host, so a removal inside it
 * is not seen.
 */
const keepHost = (
    real: Real,
    control: Element | null,
    ahead: Ahead | null,
    holders: ReadonlySet<Part>
) => {
    if (!control || !ahead?.root || canHold(control)) return;
    if (!ahead.watchedIn && canHold(ahead.root.host))
        real.hostKept = { host: ahead.root.host, by: holders };
};

/**
 * Lets the kit land for the host it kept once a change with nothing focused takes the host away or
 * stops it holding focus, on the places of the running watches around it or the main content, as
 * the loss of the control the host stood for would.
 */
const hostLost = (real: Real, control: Element | null) => {
    const kept = real.hostKept;
    if (!kept || control || canHold(kept.host)) return;
    real.hostKept = null;
    const by = new Set([...kept.by].filter((part) => running(real, part)));
    if (by.size) real.dues.push({ at: performance.now(), by, disturbed: false });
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
 * An element as a request asked from the page's body sees it: a control inside a closed root as
 * its host, since the page cannot see into the root.
 */
const fromBody = (element: Element): Element => closedRootOf(element)?.host ?? element;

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
        fromBody(from) === standing.place &&
        real.dues.some(({ at }) => at <= standing.until)
    );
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

/** A due with the parts given taken out of its order. */
const withoutParts = (due: Due, parts: ReadonlySet<Part>): Due => {
    const keep = (all: ReadonlySet<Part>) => new Set([...all].filter((part) => !parts.has(part)));
    return {
        ...due,
        by: keep(due.by),
        ...(due.owed ? { owed: { ...due.owed, parts: keep(due.owed.parts) } } : {}),
    };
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
    const answered = real.dues.filter(({ by }) => [...by].some((part) => running(real, part)));
    expect(answered.length > 0, `focus moved to ${to.id} with no loss of a control that had focus`);
    const ranked = answered.filter(({ attached }) => !attached);
    // A loss of a control focus reached unheard is not owed, as record 48 writes, so the kit may
    // land for the control it last heard focus on instead, by that control's order.
    // A part the kit may skip, as record 48 writes, leaves the order without it as well.
    const firsts = ranked.flatMap(({ heardBy, skips, ...due }) =>
        [
            due,
            ...(heardBy ? [{ at: due.at, by: heardBy, disturbed: false }] : []),
            ...(skips ? [withoutParts(due, skips)] : []),
        ].map((one) => orderFor(real, one).find((place) => canHold(place)))
    );
    const named = firsts.flatMap((one) => (one ? [one.id] : []));
    // The order takes a landing first for any loss it answered, one with a watch attached in its
    // task among them, which the order alone does not hold.
    const landing = real.landings.at(-1);
    if (landing?.place === to.id)
        landing.ordered = answered.some(
            (due) => orderFor(real, due).find((place) => canHold(place)) === to
        );
    expect(
        !ranked.length || firsts.includes(to),
        named.length
            ? `focus landed on ${to.id}, though ${named.join(' or ')} came first and takes focus`
            : `focus landed on ${to.id}, though no place the loss owes takes focus`
    );
    real.dues = [];
    real.hostKept = null;
    real.blurredUnheard = null;
    real.standing = { place: fromBody(to), until: real.movedAt + 1000 };
    real.heard = !(real.away && real.profile.silentAway);
    if (real.heard) real.keepers = keepersOf(real, to);
};

/**
 * Checks each loss whose landing's time has passed with no move: where nothing has moved focus off
 * the body since and a place it owes can take focus, the move should have landed there.
 */
const checkOwed = (real: Real) => {
    const now = performance.now();
    for (const { at, owed, disturbed, skips } of real.dues) {
        if (now - at < LANDS_WITHIN || !owed || disturbed || real.deep()) continue;
        const places = [...owed.parts]
            .filter((part) => running(real, part) && !skips?.has(part))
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

/** Where focus is as a step's record names it: the focused element's id, or null for the body. */
const idOf = (element: Element | null): string | null => element?.id ?? null;

class Command implements Step {
    constructor(
        public readonly label: string,
        private readonly act: (real: Real) => Promise<void>,
        private readonly can: (real: Real) => boolean = () => true,
        /** Whether the step only lets time pass. */
        private readonly time = false
    ) {}
    check() {
        return true;
    }
    async run(_model: Model, real: Real) {
        const from = idOf(real.deep());
        real.from = from;
        const startAt = performance.now();
        real.landings = [];
        // A step that throws is noted too, so the replay against main reads it.
        try {
            if (this.can(real)) await this.act(real);
        } finally {
            real.trace.push({
                label: this.label,
                time: this.time,
                startAt,
                endAt: performance.now(),
                from,
                to: idOf(real.deep()),
                landings: real.landings,
            });
        }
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

/**
 * A change to the page that runs in the task it is given, on its own or beside a second step: what
 * it is called, whether it can run, and the change itself.
 */
type PageChange = {
    readonly label: string;
    readonly can: (real: Real) => boolean;
    readonly apply: (real: Real) => void;
    /** The element an attribute change sets its attribute on. */
    readonly on?: (real: Real) => Element | null;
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
    on: (real) => real.element(name),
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
        ...(how === 'remove' ? {} : { on: (real: Real) => focusedOr(real, how, out) }),
    };
};

/** A change to the page as a step of its own. */
const changeStep = ({ label, can, apply, on }: PageChange) =>
    new Command(
        label,
        async (real) => {
            driverStep(real);
            await change(real, () => apply(real), false, on?.(real) ?? undefined);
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
/** A count of the driver's watch starts and changes, which the model's clock does not tell apart. */
let order = 0;

const watch = (real: Real, part: Part) => {
    const abort = new AbortController();
    const stop = real.kit(real.part(part), PLACE[part], { signal: abort.signal });
    real.stops.set(part, { abort, stop, order: (order += 1) });
};

/** Stops a part's watch, by its signal or its function, and forgets what it kept. */
const unwatch = (real: Real, part: Part, how: 'abort' | 'function') => {
    const { abort, stop } = real.stops.get(part)!;
    real.stops.delete(part);
    if (how === 'abort') abort.abort();
    else stop();
    real.keepers.delete(part);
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

/** Has the model read where focus is after an attach, as the watch does where it heard focus. */
const attached = (real: Real) => {
    if (real.heard) real.keepers = keepersOf(real, real.deep());
};

const attach = (part: Part) =>
    new Command(
        `watch ${part}`,
        async (real) => {
            driverStep(real);
            watch(real, part);
            await settled();
            attached(real);
        },
        (real) => !running(real, part)
    );

const stopWatch = (part: Part, how: 'abort' | 'function') =>
    new Command(
        `stop ${part} by ${how === 'abort' ? 'its signal' : 'its function'}`,
        async (real) => {
            driverStep(real);
            unwatch(real, part, how);
            for (const due of real.dues) due.disturbed = true;
            await settled();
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
    readonly stops?: { readonly part: Part; readonly how: 'abort' | 'function' };
    readonly after?: (real: Real) => void;
};

const besideAttach = (part: Part): Beside => ({
    label: `watch ${part}`,
    can: (real) => !running(real, part),
    apply: (real) => watch(real, part),
    attaches: true,
    after: attached,
});

const besideStop = (part: Part, how: 'abort' | 'function'): Beside => ({
    label: `stop ${part} by ${how === 'abort' ? 'its signal' : 'its function'}`,
    can: (real) => running(real, part),
    apply: (real) => unwatch(real, part, how),
    after: (real) => stopped(real, part),
    stops: { part, how },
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
                !!second.attaches,
                undefined,
                second.stops && { ...second.stops, first: secondFirst }
            );
            second.after?.(real);
        },
        (real) => first.can(real) && second.can(real)
    );
};

const frame = new Command('run a frame', (real) => pass(real, 16), undefined, true);
const settle = new Command('settle', (real) => pass(real, 100), undefined, true);
const waitStandIn = new Command(
    'wait out the stand-in',
    async (real) => {
        await pass(real, STAND_IN);
        nothingLeft(real, 'after the stand-in');
    },
    undefined,
    true
);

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

/** Main's `keepFocus`, read once before the first run. */
let mainKit: typeof keepFocus | undefined;

/** The pinned release's `keepFocus`, read once before the first run. */
let pinnedKit: typeof keepFocus | undefined;

/** The folders the sources of main and the pinned release are written to, taken away at the end. */
const folders: string[] = [];

/** Whether the kit under test's `kept.ts` reads as main's does, word for word. */
let keptAsMain = false;

/**
 * Whether a kit runs main's own code: main's copy, or the kit under test where its `kept.ts` is
 * main's. A rule main breaks excuses nothing then, since main broke it in the same code, so a run
 * after the merge, or main played against itself, is held to the model alone.
 */
const asMain = (kit: typeof keepFocus): boolean =>
    kit === mainKit || (kit === keepFocus && keptAsMain);

/**
 * Reads the package's sources at the git ref given into a folder of their own and imports its
 * `kept.ts` from there, so that copy runs with its own modules around it and shares no state with
 * the kit under test. The folder sits in the workspace's cache of installed packages, since the
 * jsdom environment imports nothing from outside the workspace. It gives back the copy's
 * `keepFocus` and whether its `kept.ts` reads as the kit under test's, word for word.
 */
const loadKit = async (ref: string) => {
    const cache = join(HERE, '../../../node_modules/.cache/kept-model');
    mkdirSync(cache, { recursive: true });
    const folder = mkdtempSync(join(cache, 'ref-'));
    folders.push(folder);
    const archive = join(folder, 'ref.tar');
    try {
        execFileSync('git', ['archive', '--format=tar', `--output=${archive}`, ref, '.'], {
            cwd: HERE,
            stdio: ['ignore', 'ignore', 'pipe'],
        });
    } catch (error) {
        throw new Error(
            `The replay reads kept.ts from ${ref}, which git cannot read here. Fetch it, or set KEPT_MODEL_MAIN to a ref that holds main.`,
            { cause: error }
        );
    }
    execFileSync('tar', ['-x', '-f', archive, '-C', folder]);
    const same =
        readFileSync(join(HERE, 'kept.ts'), 'utf8') ===
        readFileSync(join(folder, 'kept.ts'), 'utf8');
    const kept = (await import(/* @vite-ignore */ join(folder, 'kept.ts'))) as {
        readonly keepFocus: typeof keepFocus;
    };
    return { kit: kept.keepFocus, same };
};

/** Reads main's `keepFocus`, and notes whether the kit under test's `kept.ts` is main's. */
const loadMain = async (): Promise<typeof keepFocus> => {
    const { kit, same } = await loadKit(MAIN);
    keptAsMain = same;
    return kit;
};

afterAll(() => {
    for (const folder of folders) rmSync(folder, { recursive: true, force: true });
});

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

/** What one run played: its trace, what its steps took, and the error it ended on, if any. */
type Played = {
    readonly trace: Trace;
    readonly trail: readonly string[];
    readonly broke: readonly string[];
    readonly failure?: { readonly error: unknown };
};

/** The steps that took something, as a failure's words close. */
const tookOf = (trail: readonly string[]) => (trail.length ? ` (took ${trail.join(', ')})` : '');

/**
 * Runs the steps given on a fresh page under the profile given, with every part watched: first
 * against main's `kept.ts` on a copy of the steps, read and held to nothing, then against the kit
 * under test, held to the model, each to its end. Where the kit's trace parts from a landing of
 * main's it owes, the run fails with that, and a failure of the model comes after it, so a known
 * failure on main never hides a landing missed. It gives back what the kit's run played.
 */
const playBoth = async (
    profile: Profile,
    steps: Iterable<Step>,
    kit = keepFocus,
    replay = true,
    baseline = mainKit
): Promise<Played> => {
    const before = previous;
    let done = () => {};
    previous = new Promise((resolve) => {
        done = resolve;
    });
    await before;
    try {
        if (started++ % COLLECT_EVERY === 0) await collect();
        // The copy keeps main's run off the steps' own marks of what ran, which a failure prints.
        const main = replay ? await play(profile, fc.cloneIfNeeded(steps), baseline!, true) : null;
        // A kit played against its own copy is excused nothing, as with main against itself.
        const excused = asMain(kit) || kit === baseline ? null : main;
        const played = await play(profile, steps, kit, false, excused);
        const mismatch = main && compare(main.trace, played.trace, main.broke);
        if (mismatch)
            throw new Error(
                `${mismatch.words}, at step ${mismatch.step}, ${mismatch.label}${tookOf(played.trail)}`
            );
        if (main?.failure)
            throw new Error("The run against main's kept.ts failed", {
                cause: main.failure.error,
            });
        if (played.failure) throw played.failure.error;
        return played;
    } finally {
        done();
    }
};

/** Runs the steps given as `playBoth` does, for a check that reads nothing back. */
const runSteps = async (...args: Parameters<typeof playBoth>): Promise<void> => {
    await playBoth(...args);
};

/** The last step of every run, which gives a landing owed after the steps its time. */
const tail = new Command(
    "let a landing's time pass",
    (real) => pass(real, LANDS_WITHIN),
    undefined,
    true
);

/**
 * One run on its own page, which it cleans up however it ends, with the `keepFocus` given, and
 * the model's checks off for the run against main.
 */
const play = async (
    profile: Profile,
    steps: Iterable<Step>,
    kit: typeof keepFocus,
    replay: boolean,
    main: Against | null = null
): Promise<Played> => {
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
    const real = pageFor(profile, kit, replay, main);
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
        Reflect.deleteProperty(document, 'hasFocus');
        current = undefined;
    }
    return {
        trace: real.trace,
        trail: real.trail,
        broke: real.broke,
        ...(failure ? { failure } : {}),
    };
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

/** How many failures off the known list are shrunk, each within the limit, the rest as found. */
const SHRUNK_AT_MOST = 3;

/**
 * How long a profile's runs may take, so a slow run times out red: fifteen milliseconds a run,
 * over three times the four that a run and its replay against main cost on CI's runner in every
 * profile, shrinking included, so a busier runner stays within it, the shrinking it may ask, and
 * ten seconds to spare.
 */
const RUNS_TIMEOUT = 10_000 + RUNS * 15 + SHRUNK_AT_MOST * SHRINK_LIMIT;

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
 * A failure not on the known list, printed as found the moment it fails, so a timeout never loses
 * it, then shrunk within the limit where few have been, and printed again as it shrank.
 */
const reportUnknown = async (
    profile: (typeof PROFILES)[number],
    seed: number,
    found: Run,
    shrink: boolean
): Promise<string> => {
    const lines = [replayLine(seed, found, 'Found')];
    console.log(`A failure not on the known list, under the ${profile.name} profile:\n${lines[0]}`);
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
    // Each run is checked on its own, so a run that fails for a known cause never keeps the runs
    // after it from finding another.
    it.for(PROFILES)(
        'holds every invariant and every landing of main under the $name profile',
        { timeout: RUNS_TIMEOUT },
        async (profile, { signal }) => {
            const known = new Map<string, number>(KNOWN.map((cause) => [cause, 0]));
            const unknown: string[] = [];
            let index = 0;
            // A profile that times out stops at its next run, so it never runs beside the next.
            for (; index < RUNS && !signal.aborted; index += 1) {
                const seed = seedOf(index);
                const run = await runOnce(profile, seed, false);
                if (!run.failed) continue;
                const cause = KNOWN.find((one) => wordsOf(run.errorInstance).includes(one));
                if (cause) known.set(cause, known.get(cause)! + 1);
                else
                    unknown.push(
                        await reportUnknown(profile, seed, run, unknown.length < SHRUNK_AT_MOST)
                    );
            }
            const counted = [...known].filter(([, count]) => count);
            if (counted.length)
                console.log(
                    `Runs that failed for a known cause, under the ${profile.name} profile:\n` +
                        counted.map(([cause, count]) => `  ${count} × ${cause}`).join('\n')
                );
            console.log(`${profile.name}: ${index} of ${RUNS} runs finished`);
            expect(
                !unknown.length,
                `Runs that failed for a cause not on the known list:\n${unknown.join('\n')}`
            );
        }
    );
});

describe('the written limits the replay against main allows', () => {
    it.each(Object.entries(LIMITS))('finds "%s" in its record', (_name, { record, says }) => {
        const text = readFileSync(join(HERE, '../../../docs/decisions', record), 'utf8').replace(
            /\s+/g,
            ' '
        );
        expect(text.includes(says), `${record} no longer says: ${says}`);
    });
});

/** A kit that keeps nothing and never moves focus, which the replay against main has to fail. */
const stillKit: typeof keepFocus = () => () => {};

/** A kit that sends every landing to the page's main content, past the place a part names. */
const homeKit: typeof keepFocus = (part, _target, options) => mainKit!(part, 'home', options);

/** A kit that gives the inner part the outer part's place, so the outer place wins. */
const outerKit: typeof keepFocus = (part, target, options) =>
    mainKit!(part, part.id === 'inner' ? PLACE.outer : target, options);

/** A kit that gives the part in the closed root the page's main content as its place. */
const shadowHomeKit: typeof keepFocus = (part, target, options) =>
    mainKit!(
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
/**
 * A kit that watches the outer part alone and lands on its place two frames after any child is
 * taken away inside it, wherever focus was.
 */
const outerOnRemovalKit: typeof keepFocus = (part, target, options) => {
    if (part.id !== 'outer' || options?.signal?.aborted) return () => {};
    let frame = 0;
    const land = () => {
        frame = 0;
        (part.ownerDocument.getElementById(target as string) as HTMLElement).focus();
    };
    const observer = new MutationObserver(() => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
            frame = requestAnimationFrame(land);
        });
    });
    observer.observe(part, { childList: true, subtree: true });
    const stop = () => {
        observer.disconnect();
        cancelAnimationFrame(frame);
    };
    options?.signal?.addEventListener('abort', stop, { once: true });
    return stop;
};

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

/**
 * The words a run of the steps given fails with, under the profile and kit given, else nothing,
 * held to main where asked and else to the model alone.
 */
const failureOf = (
    profile: Profile,
    steps: Iterable<Step>,
    kit: typeof keepFocus,
    replay = true,
    baseline = mainKit
) =>
    runSteps(profile, steps, kit, replay, baseline).then(
        () => '',
        (error: unknown) => wordsOf(error)
    );

/** A loss's facts as a hand-built trace has them, with no limit unless one is given. */
const lossOf = (limits: Partial<LossFacts> = {}): LossFacts => ({
    at: 0,
    heard: true,
    closedRootUnwatched: false,
    keeperStopped: false,
    keeper: undefined,
    keeperStoppedBeforeLanding: false,
    around: [],
    order: 0,
    watchedAgain: false,
    inertOutsideOnly: false,
    ...limits,
});

/** A step of a hand-built trace. */
const stepOf = (
    label: string,
    from: string | null,
    to: string | null,
    landings: readonly Landing[] = []
): TraceStep => ({ label, time: true, startAt: 0, endAt: 0, from, to, landings });

/** A landing on the place given that answers the losses given. */
const landingOf = (place: string, ...answers: LossFacts[]): Landing => ({
    place,
    at: 0,
    answers,
    ordered: false,
});

/** The steps both traces share before the step a landing is owed in: a focus and its loss. */
const LOST = [
    stepOf('focus inner-a by key', null, 'inner-a'),
    stepOf('remove inner-a', 'inner-a', null),
];

/**
 * How many frames after its loss the late kit lands: on the fourth, where main's move lands in the
 * third, at the end of the time a landing is given.
 */
const LATE_FRAMES = 4;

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

describe('the comparison of a run with main', () => {
    it('fails a step where main made an owed landing and the kit moved nothing', () => {
        const main = [
            ...LOST,
            stepOf('settle', null, 'inner-place', [landingOf('inner-place', lossOf())]),
        ];
        const kit = [...LOST, stepOf('settle', null, null)];
        const mismatch = compare(main, kit);
        expect(
            mismatch?.step === 3 &&
                mismatch.label === 'settle' &&
                mismatch.words === 'main landed on inner-place, this kit moved nothing',
            `the comparison gave ${JSON.stringify(mismatch)}`
        );
    });

    it('fails a step where the kit landed somewhere other than main', () => {
        const main = [
            ...LOST,
            stepOf('settle', null, 'inner-place', [landingOf('inner-place', lossOf())]),
        ];
        const kit = [...LOST, stepOf('settle', null, 'home', [landingOf('home', lossOf())])];
        const mismatch = compare(main, kit);
        expect(
            mismatch?.words === 'this kit landed on home where main landed on inner-place',
            `the comparison gave ${JSON.stringify(mismatch)}`
        );
    });

    it("fails a landing on main's place a step after main made it", () => {
        const main = [
            ...LOST,
            stepOf('run a frame', null, 'inner-place', [landingOf('inner-place', lossOf())]),
            stepOf('run a frame', 'inner-place', 'inner-place'),
        ];
        const kit = [
            ...LOST,
            stepOf('run a frame', null, null),
            stepOf('run a frame', null, 'inner-place', [landingOf('inner-place', lossOf())]),
        ];
        const mismatch = compare(main, kit);
        expect(
            mismatch?.step === 3 &&
                mismatch.words === 'main landed on inner-place, this kit moved nothing',
            `the comparison gave ${JSON.stringify(mismatch)}`
        );
    });

    it('fails a landing the kit made where main moved nothing, which neither the order nor a limit takes', () => {
        const main = [...LOST, stepOf('settle', null, null)];
        const kit = [...LOST, stepOf('settle', null, 'home', [landingOf('home', lossOf())])];
        const mismatch = compare(main, kit);
        expect(
            mismatch?.step === 3 &&
                mismatch.words === 'this kit landed on home where main moved nothing',
            `the comparison gave ${JSON.stringify(mismatch)}`
        );
    });

    it('passes a landing the kit made where main moved nothing, which the order took', () => {
        const main = [...LOST, stepOf('settle', null, null)];
        const kit = [
            ...LOST,
            stepOf('settle', null, 'home', [{ ...landingOf('home', lossOf()), ordered: true }]),
        ];
        const mismatch = compare(main, kit);
        expect(mismatch === null, `the comparison gave ${JSON.stringify(mismatch)}`);
    });

    it('passes a landing the kit made where main moved nothing, which a limit names', () => {
        const main = [...LOST, stepOf('settle', null, null)];
        const kit = [
            ...LOST,
            stepOf('settle', null, 'home', [landingOf('home', lossOf({ heard: false }))]),
        ];
        const mismatch = compare(main, kit);
        expect(mismatch === null, `the comparison gave ${JSON.stringify(mismatch)}`);
    });

    it('holds a step where main broke a rule to the model alone', () => {
        const main = [...LOST, stepOf('settle', null, 'home', [landingOf('home', lossOf())])];
        const kit = [
            ...LOST,
            stepOf('settle', null, 'inner-place', [landingOf('inner-place', lossOf())]),
        ];
        const mismatch = compare(main, kit, [
            '2: focus landed on home, though inner-place came first',
        ]);
        expect(mismatch === null, `the comparison gave ${JSON.stringify(mismatch)}`);
    });

    it("excuses a rule main broke only while every step so far began with focus where main's did", () => {
        const rule = 'focus landed on home, though inner-place came first';
        const main = {
            trace: [
                stepOf('focus inner-control by key', null, 'inner-control'),
                stepOf('remove inner-control', 'inner-control', 'home'),
            ],
            broke: [`1: ${rule}`],
        };
        const together = [stepOf('focus inner-control by key', null, 'inner-control')];
        const split = [stepOf('focus inner-control by key', 'outer-control', 'inner-control')];
        expect(
            excuses(main, together, 'inner-control', `1: ${rule}`),
            'a break main made in the same step of a run that had not split was held against the kit'
        );
        expect(
            !excuses(main, together, 'outer-control', `1: ${rule}`),
            'a break main made in a step the kit began elsewhere was excused'
        );
        // The kit's run split from main's in its first step, and breaks the same-worded rule main
        // broke in its second, which fails the run.
        current = { replay: false, main, trace: split, from: 'inner-control', trail: [] } as never;
        let thrown = false;
        try {
            expect(false, rule);
        } catch {
            thrown = true;
        } finally {
            current = undefined;
        }
        expect(thrown, 'a break main made after the runs split was excused');
    });

    it('excuses with a limit only the loss it names', () => {
        const limited = lossOf({ keeperStopped: true });
        const both = landingOf('inner-place', limited, lossOf());
        const main = [...LOST, stepOf('settle', null, 'inner-place', [both])];
        const kit = [...LOST, stepOf('settle', null, null)];
        const mismatch = compare(main, kit);
        expect(owed(both), 'a landing that answered a loss with no limit is not owed');
        expect(
            !owed(landingOf('inner-place', limited, lossOf({ heard: false }))),
            'a landing whose every loss has a limit is owed'
        );
        expect(
            mismatch?.words === 'main landed on inner-place, this kit moved nothing',
            `the comparison gave ${JSON.stringify(mismatch)}`
        );
    });

    it("names no limit for a loss where an outer part's watch stopped in its task while the inner part's ran", async () => {
        const { trace } = await playBoth(
            CHROMIUM,
            [
                focusOn('inner-a', 'key'),
                sameTask(removal('inner-a'), besideStop('outer', 'abort'), false),
                settle,
            ],
            keepFocus,
            false
        );
        const answers = trace.flatMap(({ landings }) => landings.flatMap(({ answers }) => answers));
        expect(
            answers.length === 1 && !limitsOf(answers[0]!).length,
            `the landings answered ${JSON.stringify(answers)}`
        );
    });
});

describe('the stand-in a landing puts down', () => {
    it('leaves focus a piece handed back to the same place free for a request asked before, once the stand-in ends', async () => {
        let asked: Asked | undefined;
        let handed = false;
        let free: unknown = null;
        await playBoth(
            CHROMIUM,
            [
                focusOn('inner-a', 'key'),
                loseFocused('remove', 0),
                settle,
                new Command('ask a request off the place, then hand focus back to it', (real) => {
                    driverStep(real);
                    asked = askedNow(real.element('outside'));
                    handed = handBack(real.element('inner-place'));
                    return Promise.resolve();
                }),
                new Command('let the stand-in end', (real) => pass(real, 1000), undefined, true),
                new Command('read the request', () => {
                    free = asked && freeFor(asked);
                    return Promise.resolve();
                }),
            ],
            keepFocus,
            false
        );
        expect(handed, 'the hand-back focused nothing');
        expect(free !== null, 'focus the piece handed back was not free for the request');
    });
});

describe('the landing rule of record 52', () => {
    for (const profile of [CHROMIUM, FIREFOX_AND_WEBKIT])
        it(`moves nothing where the keeper's watch stops in the task of the change, even where an outer part still running sees its own node lost, under the ${profile.name} profile`, async () => {
            const { trace } = await playBoth(profile, [
                focusOn('shadow-control', 'key'),
                sameTask(loseFocusedChange('remove', 2), besideStop('shadow-part', 'abort'), false),
                waitStandIn,
            ]);
            expect(
                trace.every(({ landings }) => !landings.length),
                `the kit landed in ${JSON.stringify(trace)}`
            );
        });

    for (const profile of [CHROMIUM, FIREFOX_AND_WEBKIT])
        it(`counts no main content of a root whose part's watch stopped before focus lands, so focus stays on the body where the outer watch stops in the task its closed root's host goes, under the ${profile.name} profile`, async () => {
            const { trace } = await playBoth(profile, [
                focusOn('shadow-control', 'key'),
                sameTask(loseFocusedChange('remove', 2), besideStop('outer', 'abort'), false),
                waitStandIn,
            ]);
            expect(
                trace.every(({ landings }) => !landings.length),
                `the kit landed in ${JSON.stringify(trace)}`
            );
        });

    for (const profile of [CHROMIUM, FIREFOX_AND_WEBKIT])
        it(`moves nothing for a first loss once focus moved onto a control in a closed root no part watches and that control is removed, as the loss of the control that had focus last decides, under the ${profile.name} profile`, async () => {
            const { trace } = await playBoth(profile, [
                focusOn('outer-place', 'key'),
                loseFocused('remove', 0),
                focusOn('unwatched-control', 'key'),
                loseFocused('remove', 0),
                waitStandIn,
            ]);
            expect(
                trace.every(({ landings }) => !landings.length),
                `the kit landed in ${JSON.stringify(trace)}`
            );
        });

    it("lands on the middle part's place for the first of two removals while the window is away, where a script focused the second control unheard, as record 48's limit for a script's move while the window is away has it, in Chromium", async () => {
        const { trace } = await playBoth(CHROMIUM, [
            focusOn('inner-place', 'key'),
            loseFocused('remove', 0),
            windowAway,
            focusOn('outer-place', 'script'),
            loseFocused('remove', 0),
            waitStandIn,
        ]);
        const places = trace.flatMap(({ landings }) => landings.map(({ place }) => place));
        expect(places.join() === 'middle-place', `the kit landed on ${places.join() || 'nothing'}`);
    });

    it("may land for the outer part that lost its closed root's host, the first of two removals, once a script focused a second control unheard while the window is away, in Chromium", () =>
        runSteps(CHROMIUM, [
            focusOn('shadow-place', 'key'),
            loseFocused('remove', 2),
            attribute('outer-place', 'disabled', true),
            windowAway,
            focusOn('open-control', 'script'),
            loseFocused('remove', 0),
            settle,
        ]));

    it("may land on the outer part's place for a control a stopped inner watch handed it, the first of two removals, once a script focused a second control unheard while the window is away, in Chromium", () =>
        runSteps(CHROMIUM, [
            focusOn('middle-control', 'key'),
            stopWatch('middle', 'abort'),
            loseFocused('remove', 0),
            windowAway,
            focusOn('inner-a', 'script'),
            loseFocused('remove', 0),
            waitStandIn,
        ]));

    it("lands on the outer part's place where the inner part's places are gone and the outer watch, stopped in the task of the loss, runs again as focus lands", async () => {
        const { trace } = await playBoth(CHROMIUM, [
            focusOn('middle-control', 'key'),
            sameTask(loseFocusedChange('remove', 0), besideStop('outer', 'abort'), false),
            attach('outer'),
            removeOne('middle-place'),
            settle,
        ]);
        const places = trace.flatMap(({ landings }) => landings.map(({ place }) => place));
        expect(places.join() === 'outer-place', `the kit landed on ${places.join() || 'nothing'}`);
    });

    it('lands for the loss of the control that had focus last, of two before one lands', async () => {
        const { trace } = await playBoth(CHROMIUM, [
            focusOn('shadow-control', 'key'),
            sameTask(loseFocusedChange('remove', 0), besideStop('outer', 'abort'), false),
            focusOn('inner-a', 'key'),
            sameTask(loseFocusedChange('remove', 0), besideAttach('outer'), false),
            settle,
        ]);
        const places = trace.flatMap(({ landings }) => landings.map(({ place }) => place));
        expect(places.join() === 'inner-place', `the kit landed on ${places.join() || 'nothing'}`);
    });

    it("lands on the outer part's place where its watch was stopped and started again before focus lands", async () => {
        const { trace } = await playBoth(CHROMIUM, [
            focusOn('inner-place', 'key'),
            loseFocused('remove', 2),
            stopWatch('outer', 'abort'),
            attach('outer'),
            settle,
        ]);
        const places = trace.flatMap(({ landings }) => landings.map(({ place }) => place));
        expect(places.join() === 'outer-place', `the kit landed on ${places.join() || 'nothing'}`);
    });

    it('may land for a control the kit kept while the window was away once a script moved focus unheard and the page removed the part around both with the outer watch stopped in one task', () =>
        runSteps(CHROMIUM, [
            focusOn('unwatched-control', 'key'),
            windowAway,
            focusOn('outer-place', 'script'),
            sameTask(loseFocusedChange('remove', 1), besideStop('outer', 'abort'), false),
            settle,
        ]));

    it("lands on the part's place for a control in a closed root no part watches, removed with the root's host hidden in one task", async () => {
        const { trace } = await playBoth(FIREFOX_AND_WEBKIT, [
            focusOn('unwatched-control', 'key'),
            sameTask(removal('unwatched-control'), toggle('unwatched-host', 'hidden', true), false),
            frame,
            settle,
        ]);
        const places = trace.flatMap(({ landings }) => landings.map(({ place }) => place));
        expect(places.join() === 'inner-place', `the kit landed on ${places.join() || 'nothing'}`);
    });

    for (const profile of [CHROMIUM, FIREFOX_AND_WEBKIT])
        it(`lands on the page's main content where a script moves focus inside a closed root off the watched part there and the page hides the part around the root in the same task, under the ${profile.name} profile`, async () => {
            const { trace } = await playBoth(profile, [
                focusOn('shadow-place', 'key'),
                sameTask(toggle('outer', 'hidden', true), besideFocus('closed-control'), true),
                settle,
            ]);
            const places = trace.flatMap(({ landings }) => landings.map(({ place }) => place));
            expect(places.join() === 'home', `the kit landed on ${places.join() || 'nothing'}`);
        });

    it('moves nothing where the control that had focus last is lost in a part whose watch the page stops before focus lands, after a script moved focus there from a control removed in the same task', async () => {
        const { trace } = await playBoth(FIREFOX_AND_WEBKIT, [
            focusOn('inner-place', 'key'),
            sameTask(removal('inner-place'), besideFocus('middle-control'), false),
            removeOne('middle-control'),
            stopWatch('middle', 'abort'),
            settle,
        ]);
        expect(
            trace.every(({ landings }) => !landings.length),
            `the kit landed in ${JSON.stringify(trace)}`
        );
    });

    it('names the limit for a landing that answered a loss whose keeper stopped before it landed', async () => {
        const { trace } = await playBoth(
            CHROMIUM,
            [
                focusOn('inner-place', 'key'),
                sameTask(removal('inner-place'), besideFocus('middle-control'), false),
                removeOne('middle-control'),
                stopWatch('middle', 'abort'),
                settle,
            ],
            pinnedKit,
            false
        );
        const answers = trace.flatMap(({ landings }) => landings.flatMap(({ answers }) => answers));
        expect(
            answers.length === 1 && limitsOf(answers[0]!).includes('stopped before focus lands'),
            `the landings answered ${JSON.stringify(answers)}`
        );
    });
});

describe('the replay against main', () => {
    // A kit played against its own copy is excused nothing, so a rule it breaks fails the run as
    // the model has it, as a nightly run after the merge plays main against main. The pinned
    // release breaks these rules whatever main runs.
    for (const [name, steps, rule] of [
        [
            'two removals before one lands',
            [
                focusOn('outer-place', 'key'),
                loseFocused('remove', 0),
                focusOn('unwatched-control', 'key'),
                loseFocused('remove', 0),
                waitStandIn,
            ],
            'focus landed on home, though inner-place came first and takes focus',
        ],
        [
            "a closed root's host made inert after a removal",
            [
                stopWatch('outer', 'abort'),
                focusOn('inner-b', 'key'),
                loseFocused('remove', 0),
                focusOn('shadow-place', 'key'),
                loseFocused('inert', 2),
                removeOne('outer-place'),
            ],
            'focus landed on inner-place, though home came first and takes focus',
        ],
    ] as const)
        it(`fails ${PINNED} against itself where it breaks the order rule, on ${name}`, async () => {
            const words = await failureOf(CHROMIUM, steps, pinnedKit!, true, pinnedKit);
            expect(words.includes(rule), `the run failed with: ${words || 'nothing'}`);
        });

    it('fails a run where main lands and a kit that never moves does not', async () => {
        const words = await failureOf(
            CHROMIUM,
            [focusOn('inner-a', 'key'), loseFocused('remove', 0), settle],
            stillKit
        );
        expect(
            words.includes('main landed on inner-place, this kit moved nothing, at step 3, settle'),
            `the run failed with: ${words}`
        );
    });

    it('fails a run where the kit lands somewhere other than main', async () => {
        const words = await failureOf(
            CHROMIUM,
            [focusOn('inner-a', 'key'), loseFocused('remove', 0), settle],
            homeKit
        );
        expect(
            words.includes('this kit landed on home where main landed on inner-place'),
            `the run failed with: ${words}`
        );
    });

    // A landing is held to the step main made it in, with no time of its own, so a kit that
    // lands a frame after main fails even where the model's own time for a landing allows it.
    it("fails a run where the kit lands on main's place a frame after main", async () => {
        const words = await failureOf(
            CHROMIUM,
            [focusOn('inner-a', 'key'), loseFocused('remove', 0), frame, frame, frame, frame],
            lateKit(LATE_FRAMES)
        );
        expect(
            words.includes('main landed on inner-place, this kit moved nothing'),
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

    it('fails a run where a known check fails in the step the kit parts from main, with the replay and not the known cause', async () => {
        const words = await failureOf(
            CHROMIUM,
            [focusOn('inner-a', 'key'), loseFocused('remove', 0), settle],
            stillKit
        );
        expect(
            words.includes('this kit moved nothing') &&
                !KNOWN.some((cause) => words.includes(cause)),
            `the run failed with: ${words}`
        );
    });

    it('marks as run only the steps the kit under test ran, up to the step that threw', async () => {
        const [steps] = fc.sample(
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
            outerKit,
            false
        );
        expect(
            words.includes('focus landed on outer-place, though inner-place came first'),
            `the run failed with: ${words}`
        );
    });

    it("takes the order of the control the kit last heard focus on for the loss of one a script focused unheard while the window was away, so a landing on the outer part's place is in order, in Chromium", () =>
        runSteps(
            CHROMIUM,
            [
                focusOn('closed-control', 'key'),
                windowAway,
                focusOn('shadow-place', 'script'),
                attribute('outer', 'inert', true),
                sameTask(toggle('outer', 'inert', false), besideFocus('outer-place'), true),
                settle,
            ],
            keepFocus,
            false
        ));

    it("keeps the order of a control a script focused unheard in the task that removed the one before, which the kit read as that task's check ran, so a landing on the middle part's place is in order, in Chromium", () =>
        runSteps(
            CHROMIUM,
            [
                focusOn('outer-place', 'key'),
                windowAway,
                sameTask(removal('outer-place'), besideFocus('middle-control'), false),
                removeOne('middle-control'),
                waitStandIn,
            ],
            keepFocus,
            false
        ));

    it("fails a run that lands on the page's main content for a part in a closed root, whose places refuse focus", async () => {
        const words = await failureOf(FIREFOX_AND_WEBKIT, SHADOW_HOME, shadowHomeKit, false);
        expect(words.includes('focus landed on home'), `the run failed with: ${words}`);
    });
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

    it('moves nothing for a control a script blurred while the window was away, once it is hidden, where that blur is heard', () =>
        runSteps(FIREFOX_AND_WEBKIT, [
            focusOn('outer-control', 'key'),
            windowAway,
            scriptBlur,
            attribute('outer-control', 'hidden', true),
            waitStandIn,
        ]));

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
    it('fails a kit that lands on the place of the part around the control the kit last heard, where that control stays and a script focused another unheard while the window is away and the page removed it, in Chromium', async () => {
        const words = await failureOf(
            CHROMIUM,
            [
                focusOn('outer-control', 'key'),
                windowAway,
                focusOn('inner-a', 'script'),
                removeOne('inner-a'),
                settle,
            ],
            outerOnRemovalKit,
            false
        );
        expect(
            words.includes('focus landed on outer-place, though inner-place came first'),
            `the run failed with: ${words || 'nothing'}`
        );
    });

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

    it('lands on the main content where a script focused another control while the window was away and the page then hid both, where focus stays on a hidden control until the next frame', () =>
        runSteps(PROFILES[2]!, [
            focusOn('middle-control', 'key'),
            windowAway,
            focusOn('outer-place', 'script'),
            attribute('outer', 'hidden', true),
            waitStandIn,
            focusedOn('home'),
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

// Two limits main shares, which record 48 writes and the model lets the kit keep, each held where
// it stops: a stop by the keeper's signal after an `inert` outside its closed root, and an outer
// watch stopped in the task of the change and watched again before focus lands. The kit is held to
// the model alone, since main breaks the same rule and would excuse it.
describe("kept focus under record 48's limits for a stop in the task of the change", () => {
    it.each(PROFILES)(
        "may land on the outer part's place where the page makes the closed root's host inert and then stops the keeper by its signal in the same task, under the $name profile",
        (profile) =>
            runSteps(
                profile,
                [
                    focusOn('shadow-control', 'key'),
                    sameTask(
                        toggle('closed-host', 'inert', true),
                        besideStop('shadow-part', 'abort'),
                        false
                    ),
                    waitStandIn,
                ],
                keepFocus,
                false
            )
    );

    for (const [how, first] of [
        ['function', false],
        ['abort', true],
    ] as const)
        it(`fails a kit that lands where the page stops the keeper ${first ? 'by its signal before' : 'by its function after'} making the closed root's host inert`, async () => {
            const words = await failureOf(
                CHROMIUM,
                [
                    focusOn('shadow-control', 'key'),
                    sameTask(
                        toggle('closed-host', 'inert', true),
                        besideStop('shadow-part', how),
                        first
                    ),
                    waitStandIn,
                ],
                pinnedKit!,
                false
            );
            expect(
                words.includes(
                    'focus moved to outer-place with no loss of a control that had focus'
                ),
                `the run failed with: ${words || 'nothing'}`
            );
        });

    it.each(PROFILES)(
        'may skip the outer part, whose watch the page stops by its signal and then takes the control away in one task, once it is watched again before focus lands, under the $name profile',
        (profile) =>
            runSteps(
                profile,
                [
                    focusOn('shadow-place', 'key'),
                    sameTask(removal('shadow-place'), besideStop('outer', 'abort'), true),
                    attach('outer'),
                    settle,
                ],
                keepFocus,
                false
            )
    );

    it.each(PROFILES)(
        'may skip the middle part, whose watch the page stops by its function in the task that takes the control away, once it is watched again before focus lands, under the $name profile',
        (profile) =>
            runSteps(
                profile,
                [
                    focusOn('inner-place', 'key'),
                    sameTask(removal('inner-place'), besideStop('middle', 'function'), false),
                    attach('middle'),
                    settle,
                ],
                keepFocus,
                false
            )
    );

    it('fails a kit that skips the outer part where the page stops its watch by its signal after taking the control away, and watches it again before focus lands', async () => {
        const words = await failureOf(
            CHROMIUM,
            [
                focusOn('shadow-place', 'key'),
                sameTask(removal('shadow-place'), besideStop('outer', 'abort'), false),
                attach('outer'),
                settle,
            ],
            pinnedKit!,
            false
        );
        expect(
            words.includes("a lost control's move did not land, though outer-place takes focus"),
            `the run failed with: ${words || 'nothing'}`
        );
    });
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
