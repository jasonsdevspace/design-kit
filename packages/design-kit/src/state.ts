import { isElement, isOff } from './find.js';

/*
 * The state the parts of the controls share, held once for a page however its bundler splits them:
 * the visitor's last press and how many inputs they have made, how many times the page has gone out
 * of sight or come back, the focus the kit last handed back, what the browser hands focus back to
 * as each dialog closes, and the forms the kit checks with the steppers in them. It is the one
 * module of the controls that does something as it loads, adding the listeners that note inputs on
 * the page and in each frame of its own origin, focus entering a frame, a frame's page going and
 * the page going out of sight, so the package names it in `sideEffects`. A plain value is written
 * only here, and what another module writes is held in an object or a map. No entry of the package
 * names this module, so a page imports it only through `./controls`.
 */

/** A button or a link by its role, which Enter presses, and Space too but for a link. */
const ROLE_ACTIVATOR = '[role="button"], [role="link"], [role="menuitem"]';
/** What a press is made on: a button or a link, native or by its role. */
const ACTIVATOR = [
    'button',
    'a[*|href]',
    'input[type="button"]',
    'input[type="submit"]',
    'input[type="reset"]',
    'input[type="image"]',
    'summary',
    ROLE_ACTIVATOR,
].join(', ');
/** Keys that move rather than press. */
const MOVES = [
    'Tab',
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'Home',
    'End',
    'PageUp',
    'PageDown',
];

/**
 * Whether an event presses a button or a link that is not off and is not in a row of tabs, told by
 * its type and its target's node type rather than the page's classes, which a frame's are not.
 */
const presses = (event: Event): boolean => {
    if (event.type === 'submit') return true;
    // The control itself, inside a shadow root too, where the document hears its host instead.
    const [target] = event.composedPath();
    if (!isElement(target) || target.closest('[role="tablist"]')) return false;
    if (event.type === 'keydown') {
        const { key } = event as KeyboardEvent;
        const own = target.closest(ROLE_ACTIVATOR);
        return (
            own === target &&
            !isOff(own) &&
            (key === 'Enter' || (key === ' ' && own.getAttribute('role') !== 'link'))
        );
    }
    const control = target.closest(ACTIVATOR);
    return control !== null && !isOff(control);
};

/**
 * How many times the page has gone out of sight or come back, the rule for which request is
 * dropped. A browser runs no frame while the page is out of sight, so a request that sees this
 * change before its frame was waiting while the visitor was away, and is dropped so focus does not
 * jump when they come back. The page is told it is going before it stops drawing, so a request
 * whose frame the browser runs on the way back, before it tells the page, is dropped too.
 */
export let sightChanges = 0;

/**
 * When the visitor's last input was a press on a button or a link, or a submit, that no view has
 * taken focus for, and how many inputs they have made, on the page or inside a frame of its own
 * origin, so a press handed back is not handed back over a later one. A press is any click or
 * submit, a script's among them, so a page's own `click()` and a test's count. A key that moves or
 * types clears it, so a Tab, an arrow along a row of tabs or typing in a field leaves none, as a
 * click on nothing does, while a pointer going down to scroll leaves it. A press on a control that
 * is off or in a row of tabs counts for nothing, since an off control only says why it is off and a
 * tab keeps focus as its panel changes, and Enter or Space on a control a page makes a button or a
 * link by its role counts, since no click follows them. The press keeps the control it was made
 * on, inside a closed shadow root the kit hears too, so a view it brings reads where focus was
 * through it.
 */
export const press: { at: number | null; on: Element | null } = { at: null, on: null };
export let inputs = 0;
/**
 * Notes a press made now on the event's first target as this listener sees it, or clears it, given
 * whether the event presses.
 */
const pressFor = (event: Event, pressed: boolean): void => {
    const [target] = event.composedPath();
    if (pressed && isElement(target)) {
        press.at = performance.now();
        press.on = target;
    } else press.at = press.on = null;
};
const heard = (event: Event) => {
    if (event.type === 'load') {
        sweep((event.target as Partial<HTMLIFrameElement> | null)?.contentWindow);
        return;
    }
    if (event.type !== 'submit') hearOpen(event);
    // A keydown with no key, as autofill sends, is no input of the visitor's.
    const { key } = event as Partial<KeyboardEvent>;
    if (event.type === 'keydown' && typeof key !== 'string') return;
    const pressed = presses(event);
    // A key that neither presses, types nor moves leaves the press as it is.
    if (typeof key === 'string' && !pressed && key.length !== 1 && !MOVES.includes(key)) return;
    pressFor(event, pressed);
    // Kept only once a closed root is heard, since only a root's listener asks.
    if (closedHeard.any) counted.add(event);
    inputs += 1;
};

/** The inputs already counted, so one heard on the page and again inside a root counts once. */
const counted = new WeakSet<Event>();

/** Whether the kit hears any closed shadow root yet, set by the focus module as it hears one. */
export const closedHeard = { any: false };

/**
 * Hears an input inside a shadow root the kit hears, after the kit's listener on the document. In a
 * closed root the page saw the input only as made on the root's host, and in an open one it never
 * saw a submit, which does not leave the root. A press on a control in the root is taken as a
 * press, with the control it was made on, and counted where the page did not count it, as for
 * Enter, which is no input on a closed root's host, or a submit. Anything else was heard on the
 * page already, and an input aimed at the host itself never reaches the root.
 */
export const heardInRoot = (event: Event): void => {
    // An open root inside this one is heard from here, since the page never sees into this root.
    if (event.type !== 'submit') hearOpen(event);
    if (!presses(event)) return;
    pressFor(event, true);
    if (counted.has(event)) return;
    counted.add(event);
    inputs += 1;
};
/**
 * Clears a standing press as a key that moves focus does, counted as an input so a focus request
 * called off does not hand the press back.
 */
const clear = () => {
    press.at = press.on = null;
    inputs += 1;
};

/**
 * The hosts of the shadow roots the kit hears, each once. Unlike a document, which `open()`
 * strips of its listeners, a shadow root keeps them as long as it lives, so a set of the roots
 * heard stays true, and a root that is dropped goes with its host.
 */
export const heardHosts = new WeakSet<Element>();

/** Hears a submit inside an open shadow root, once for each root. */
export const hearOpenRoot = (node: EventTarget | null | undefined): void => {
    const root = node as Partial<ShadowRoot> | null | undefined;
    if ((root as Partial<Node> | null | undefined)?.nodeType !== 11) return;
    if (!root?.host || root.mode !== 'open' || heardHosts.has(root.host)) return;
    heardHosts.add(root.host);
    (root as ShadowRoot).addEventListener('submit', heardInRoot, true);
};

/**
 * Hears a submit inside each open shadow root that focus enters or an input passes through. A
 * submit never leaves the root its form is in, while focus entering the root and the key or click
 * that sends a form reach the page first, so the root is heard in time for the submit that follows,
 * a field a phone fills and that sends its own form among them. Only a form a script submits inside
 * a root focus never entered is not heard.
 */
export const hearOpen = (event: Event): void => {
    for (const node of event.composedPath()) hearOpenRoot(node);
};

/**
 * Hears each open shadow root around what has focus as the module loads, followed into each frame
 * of the page's own origin that holds it, as `beneath` follows it, since focus that entered a root
 * before the kit loaded sent no event the kit could hear.
 */
const hearOpenFocused = () => {
    for (let at = document.activeElement; at;) {
        if (at.shadowRoot) {
            hearOpenRoot(at.shadowRoot);
            at = at.shadowRoot.activeElement;
        } else at = docIn((at as Partial<HTMLIFrameElement>).contentWindow)?.activeElement ?? null;
    }
};

/** The document a window shows, where it is of the page's own origin, read in a try. */
export const docIn = (win: Window | null | undefined): Document | null => {
    try {
        return win?.document ?? null;
    } catch {
        return null;
    }
};

/**
 * What has focus, read from the page down: followed into each shadow root that holds it, and into
 * each frame of the page's own origin that has it, an object showing a document among them, to the
 * control focused inside the frame or to the frame's body where nothing is. A frame of another
 * origin shows nothing inside, so focus there reads as the frame, and a closed shadow root as its
 * host, unless it is among the closed roots given, by their hosts, which the focus module passes
 * for a piece drawn inside one. A frame's own record is read only while focus is in the frame, so
 * a control it last focused is never taken for focus once a visitor has moved on. It sits here,
 * beside the presses, so the module that hears them reads focus by the one reader without the rest
 * of the focus module.
 */
export const deepActive = (closed?: ReadonlyMap<Element, ShadowRoot>): Element | null => {
    let active = document.activeElement;
    for (let next; (next = beneath(active, closed));) active = next;
    return active;
};

/**
 * What has focus one level beneath an element that holds it: inside its shadow root, an open one or
 * a closed one around the reader's node, or inside the frame it shows, and where that frame is of
 * another origin, inside a frame of the page's origin it holds that has focus, by the rule of the
 * limits below.
 */
const beneath = (
    active: Element | null,
    closed?: ReadonlyMap<Element, ShadowRoot>
): Element | null | undefined => {
    const root = active?.shadowRoot ?? (active ? closed?.get(active) : undefined);
    if (root?.activeElement) return root.activeElement;
    const win = (active as Partial<HTMLIFrameElement> | null)?.contentWindow;
    if (!active || !win) return undefined;
    const doc = docIn(win);
    if (doc) return reads(active, doc) ? doc.activeElement : undefined;
    // The frame of another origin is kept by its window, so a view lifting an element out of it
    // finds the frame without a search, inside a closed shadow root too.
    crossed.set(win, active);
    const walk = walkBelow(active.ownerDocument);
    return walk && walkOwn(win, walk, (own) => carried.has(own) && own.hasFocus())?.activeElement;
};

/**
 * Each frame of another origin the reader has gone through, by the window it shows, so the frame
 * that holds a window of the page's origin inside it is found again where no search can reach it.
 */
export const crossed = new WeakMap<Window, Element>();

/**
 * How far the kit goes inside an embed, a frame of another origin that the page's own frames hold.
 * Each read of focus and each hearing of frames walks an embed's windows again, catching an error
 * for each one of another origin, so without a limit an embed that nests many frames would make
 * each press, close and load pay for all of them. The rule: an embed has one budget of 64 windows
 * and 8 levels down. A walk inside it reads each level before the next and spends a window and a
 * level on each window it visits. Each document of the page's origin a walk finds inside an embed
 * carries what that walk had left there, the most any walk had, and every later walk that starts
 * from that document, a read crossing into it, the hearing of a frame loading in it or of the
 * frames around focus in it, goes on from what it carries rather than from a fresh budget, so no
 * event takes a walk past the embed's limits. The hearing finds those documents, and a read goes
 * only into one that carries a walk, so a frame inside an embed is read exactly when it is heard.
 * A read goes no further inside a document of the page's origin that has no focus, since nothing
 * under it can hold focus, while the hearing goes on inside it.
 */
const WALK_WINDOWS = 64;
const WALK_DEPTH = 8;

/** What a walk has left: the windows it may still visit and the levels it may still go down. */
type Walk = { left: number; depth: number };

/** What each document of the page's origin found inside an embed carries, by the rule above. */
const carried = new WeakMap<Document, Walk>();

/** Has a document carry the walk given, unless it carries more already. */
const carry = (doc: Document, walk: Walk | undefined): void => {
    if (walk && (carried.get(doc)?.left ?? -1) < walk.left) carried.set(doc, { ...walk });
};

/**
 * The walk for the windows under a frame in the document given: a fresh one for an embed, a frame
 * of another origin in a document outside every embed, and inside an embed what the document
 * carries less the frame's own window and level, or null past the limits.
 */
const walkBelow = (doc: Document | null): Walk | null => {
    const above = doc ? carried.get(doc) : undefined;
    if (!above) return { left: WALK_WINDOWS, depth: WALK_DEPTH };
    return above.left > 0 && above.depth > 0
        ? { left: above.left - 1, depth: above.depth - 1 }
        : null;
};

/**
 * Whether the kit reads and hears the document of the page's origin a frame shows: any outside
 * every embed, and inside one only a document that carries a walk.
 */
const reads = (frame: Element, doc: Document | null): boolean =>
    !!doc && (carried.has(doc) || !carried.has(frame.ownerDocument));

/**
 * Walks the windows under a window inside an embed, level by level, through frames of either
 * origin, spending the walk given, and hands each document of the page's origin it meets to the
 * check given with what the walk has left there. A check that accepts the document ends the walk
 * with it, one that turns it down keeps the walk out of it, and one that gives nothing walks on
 * inside it. The page reaches those windows though it cannot read a document of another origin.
 */
const walkOwn = (
    win: Window,
    walk: Walk,
    accepts: (doc: Document, walk: Walk) => boolean | void
): Document | null => {
    let level = [win];
    for (let depth = walk.depth; depth > 0 && level.length > 0; depth -= 1) {
        const below: Window[] = [];
        for (const at of level)
            for (let index = 0; index < at.length; index += 1) {
                const child = at[index];
                if (!child) continue;
                if (walk.left === 0) return null;
                walk.left -= 1;
                const doc = docIn(child);
                const accepted = doc ? accepts(doc, { left: walk.left, depth: depth - 1 }) : null;
                if (accepted) return doc;
                if (accepted !== false && child.length > 0) below.push(child);
            }
        level = below;
    }
    return null;
};

/**
 * Hears the inputs made in a document and the load of each frame in it, the blur of its window and,
 * for a frame's window, its page going. A press or a key inside a frame counts as one on the page
 * does. The DOM ignores a listener added again with the same type, callback and capture, so a
 * document and a window are heard once however often they are reached, a document written again
 * with `open()`, which loses its listeners, is heard again at its load, and a frame that leaves the
 * page or loads another page takes its document's listeners with it.
 */
const hear = (doc: Document) => {
    for (const type of ['keydown', 'click', 'submit', 'load'])
        doc.addEventListener(type, heard, true);
    // Focus entering an open shadow root counts for nothing, but hears the root's submits.
    doc.addEventListener('focusin', hearOpen, true);
    const win = doc.defaultView;
    if (!win) return;
    win.addEventListener('blur', entered);
    if (win !== window) win.addEventListener('pagehide', next);
};
/**
 * Hears a window's document where it is of the page's own origin, and each window under it, so the
 * page and every frame of its own origin in its window tree are heard as they are found, at any
 * depth, an object and a frame element as an iframe is, and inside an embed by the rule of the
 * limits, going on from what a document there carries. Nothing is heard inside a frame of another
 * origin, which shows no document, nor from a window other than the page's whose parent cannot be
 * read and whose document carries nothing, since how far a walk went there is not known.
 */
const sweep = (win: Window | null | undefined) => {
    if (!win) return;
    const doc = docIn(win);
    const above = docIn(win.parent);
    let walk = doc ? carried.get(doc) : undefined;
    if (walk) walk = { ...walk };
    else if (above && carried.has(above)) {
        walk = walkBelow(above) ?? undefined;
        if (!walk) return;
        if (doc) hearIn(doc, walk);
    } else if (!above && win !== window) return;
    else if (doc) {
        hear(doc);
        for (let i = 0; i < win.length; i += 1) sweep(win[i]);
        return;
    } else walk = walkBelow(null) as Walk;
    walkOwn(win, walk, hearIn);
};

/** Hears a document of the page's origin found inside an embed, carrying what the walk has left. */
const hearIn = (doc: Document, walk: Walk): void => {
    carry(doc, walk);
    hear(doc);
};

/**
 * Hears a frame's document and the document of each frame around it, out to the page, and returns
 * whether any of those frames sits in a shadow root, where the walk of the window tree misses it.
 */
const hearOut = (inner: Document): boolean => {
    let missed = false;
    for (let doc: Document | undefined = inner; doc && doc !== document;) {
        sweep(doc.defaultView);
        const frame: Element | null | undefined = doc.defaultView?.frameElement;
        missed ||= frame?.getRootNode() !== frame?.ownerDocument;
        doc = frame?.ownerDocument;
    }
    return missed;
};
/**
 * Follows focus as it enters a frame, from the window that lost it, with the count of inputs as it
 * did. A read that ends inside a frame of the page's own origin hears that frame and each around
 * it, and one that ends on a body of the window that lost focus, which Firefox reads during the
 * blur, is read again a task later. A frame inside a shadow root is the one the walk of the window
 * tree misses, so where the read had to wait a task to find one and no input has been heard since
 * the blur, a click in it may have come first unheard, and the press is cleared as it is heard.
 * Where the read ends on a frame whose document the kit neither hears nor reads, one of another
 * origin or one past the limits inside an embed, focus sits where no input can be heard while the
 * page has focus, and the press is cleared. Where it ends on an element of the window that lost
 * focus that is no body, as a closed shadow root's host is, the press is cleared a task later if
 * the page still has focus, since a browser may still say it has focus during the blur that leaves
 * the window. Returns whether it is done.
 */
const follow = (from: Window, count: number, late: boolean): boolean => {
    const at = deepActive();
    if (!at) return true;
    const own = at.ownerDocument;
    const inner = (at as Partial<HTMLIFrameElement>).contentWindow;
    if (inner === undefined) {
        if (own.defaultView !== from) {
            if (hearOut(own) && late && inputs === count) clear();
        } else if (at.localName === 'body') return false;
        else
            setTimeout(() => {
                if (document.hasFocus()) clear();
            });
        return true;
    }
    sweep(inner);
    if (!reads(at, docIn(inner)) && document.hasFocus()) clear();
    return true;
};
/**
 * A heard window losing focus while the page keeps it, as focus moves into a frame, out of one or
 * between two, on a click or a key, ahead of the click that moved it. The window tree is walked at
 * once, so a frame in it is heard before that click, and focus is followed into a frame the walk
 * does not reach, as one inside a shadow root is, in a microtask, or in a task where Firefox still
 * reads the body. Focus leaving the browser window, where the page has lost focus, clears nothing.
 */
const entered = (event: Event) => {
    if (!document.hasFocus()) return;
    sweep(window);
    const from = event.currentTarget as Window;
    const count = inputs;
    queueMicrotask(() => {
        if (!follow(from, count, false)) setTimeout(() => follow(from, count, true));
    });
};
/**
 * A heard frame's page going, as a form sent inside it or a new address takes it on. No event hands
 * the page the next document before its load, and the frame's window shows it a task later in every
 * engine measured, so it is read then and heard at once. A frame taken from the page is passed
 * over, a page brought back from the back and forward cache shows the same document and is heard
 * already, a next page inside an embed carries what the page going carried, and a next page of
 * another origin, which shows no document, clears the press where focus reads as that frame. A read
 * that finds the old document still there leaves the next page to its load.
 */
const next = (event: Event) => {
    const win = event.currentTarget as Window;
    const old = docIn(win);
    setTimeout(() => {
        if (win.closed) return;
        const doc = docIn(win);
        if (doc) {
            if (doc === old) return;
            // The next page takes the place of the one going, inside an embed as far as it went.
            if (old) carry(doc, carried.get(old));
            sweep(win);
        } else if (
            (deepActive() as Partial<HTMLIFrameElement> | null)?.contentWindow === win &&
            document.hasFocus()
        )
            clear();
    });
};

// The one thing the module does as it loads, in a page, so the press that brings a page's first
// view is heard and a request made before the page went out of sight is known. It notes inputs,
// frames loading, focus entering a frame and a frame's page going, on the page and in each frame of
// its own origin, focus entering an open shadow root, by a listener for focus coming in, so the
// root's submits are heard, the open shadow roots focus was already in as the module loaded, by a
// walk out from what has focus into each such root and frame, and each time the page goes out of
// sight or comes back, and nothing else.
if (typeof document !== 'undefined') {
    sweep(window);
    hearOpenFocused();
    document.addEventListener('visibilitychange', () => {
        sightChanges += 1;
    });
}

/** The element the kit last handed focus back to as a piece closed or left, and when. */
export const handed: { to: Element | null; at: number } = { to: null, at: 0 };

/**
 * For each attached dialog, what had focus as it opened, kept as the deep reader gives it, which
 * the browser may hand focus back to as the dialog closes, ahead of the close event, and focus that
 * reads the same through `seen`, for the dialog's document or for the page's, counts as so handed.
 * Kept until the dialog's close is handled or it is taken down, until a request lands while focus
 * is there, or until a request finds the dialog gone from the page.
 */
export const restoring = new Map<HTMLDialogElement, Element>();

/** What checks a form, and clears what its check drew, from an attach in it. */
export type Checker = {
    readonly check: (event: SubmitEvent, whole: HTMLFormElement) => void;
    readonly clear: () => boolean;
    readonly cleared: () => void;
};

/** A form the kit checks, with the attaches in it and the marks they set on fields not in error. */
export type CheckedForm = {
    readonly checkers: Checker[];
    readonly marks: Set<Element>;
    readonly stop: () => void;
};

/** The forms the kit checks, each once however many of its parts are attached. */
export const checkedForms = new WeakMap<HTMLFormElement, CheckedForm>();

/**
 * What each attached stepper does as its form refuses it or is reset, by its value: it takes back
 * its own words not yet said, so the form's message is the one message, and shows its own error.
 */
export const formSteppers = new WeakMap<Element, (reset: boolean) => void>();
