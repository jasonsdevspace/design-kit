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
    if (dropped(event)) return;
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
    if (dropped(event)) return;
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
    if (
        (root as Partial<Node> | null | undefined)?.nodeType !== 11 ||
        !root?.host ||
        root.mode !== 'open' ||
        heardHosts.has(root.host)
    )
        return;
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
    if (!dropped(event)) for (const node of event.composedPath()) hearOpenRoot(node);
};

/**
 * Whether an event was heard on a document, or a shadow root in one, that a later walk of its embed
 * no longer reaches, which is heard no more.
 */
const dropped = (event: Event): boolean => {
    const at = event.currentTarget as Node | null;
    const doc = (at?.ownerDocument ?? at) as Document;
    return listed.has(doc) && !isListed(doc);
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
 * another origin, inside the frame of the page's origin listed in it that has focus, by the rule of
 * the limits below.
 */
const beneath = (
    active: Element | null,
    closed?: ReadonlyMap<Element, ShadowRoot>
): Element | null | undefined => {
    // The closed roots are kept by their hosts, never null, so no root is found for no element.
    const root = active?.shadowRoot ?? closed?.get(active as Element);
    if (root?.activeElement) return root.activeElement;
    const win = (active as Partial<HTMLIFrameElement> | null)?.contentWindow;
    // Only a set element gives a window, so past this the element is set.
    if (!win) return undefined;
    const doc = docIn(win);
    if (doc) return reads(active as Element, doc) ? doc.activeElement : undefined;
    // The frame of another origin is kept by its window, so a view lifting an element out of it
    // finds the frame without a search, inside a closed shadow root too.
    crossed.set(win, active as Element);
    return (focusedIn(win) ?? walkAgain(win, active as Element))?.activeElement;
};

/**
 * The document with focus in an embed whose list holds none, which may hold a frame made since its
 * last walk, found by walking the embed shown in the frame given again. A frame inside an embed
 * shows no embed of its own, and no listed document reports focus while the page itself has none.
 */
const walkAgain = (embed: Window, frame: Element): Document | undefined => {
    if (listed.has(frame.ownerDocument) || !document.hasFocus()) return;
    rewalks += 1;
    hearEmbed(embed);
    return focusedIn(embed);
};

/**
 * Each frame of another origin the reader has gone through, by the window it shows, so the frame
 * that holds a window of the page's origin inside it is found again where no search can reach it.
 */
export const crossed = new WeakMap<Window, Element>();

/**
 * How far the kit goes inside an embed, a frame of another origin that a document of the page's
 * origin outside every embed holds. Each window of another origin costs a caught error to visit, so
 * without a limit an embed that nests many frames would make each press, close and load pay for all
 * of them. The rule: the kit hears an embed by one walk from its top, level by level through frames
 * of either origin, that visits at most 64 windows and goes at most 8 levels down, and lists each
 * document of the page's origin it meets. A frame inside a shadow root of a listed document, which
 * no walk of windows reaches, is kept once focus is followed into it and walked as a frame of that
 * document by every later walk, within the same limits. Only the latest walk's list counts, so a
 * document a later walk no longer reaches is neither read nor heard. A read of focus goes into an
 * embed only through that list, taking the last document on it that has focus, the deepest of the
 * one chain that does, so it reads a frame inside an embed exactly when the kit hears it. It visits
 * the embed's own window and asks at most 64 documents whether they have focus, and where none has,
 * as after a frame made since the last walk takes it, it walks the embed again, up to 65 windows in
 * all, and asks the new list, up to 128 questions in all, bounded where reading once walked an
 * embed's whole tree. A load or a next page inside an embed walks the whole embed again too, at the
 * same cost, so no event takes a walk past the limits. A next page of another origin there walks it
 * before its read of focus, and where that read finds no listed document with focus it walks the
 * embed once more, so that one event visits up to 129 windows and asks up to 128 questions. A frame
 * past either limit is neither read nor heard. Focus there reads as the frame above it, and a press
 * standing as focus moves there is cleared, since an input there goes unheard.
 */
const WALK_WINDOWS = 64;
const WALK_DEPTH = 8;

/** The documents of the page's origin each embed's last walk listed, by the embed's window. */
const inside = new WeakMap<Window, Document[]>();

/** The embed that listed each document of the page's origin inside one, by the document. */
const listed = new WeakMap<Document, Window>();

/** Whether the latest walk of its embed listed a document, so a walk past the limit drops it. */
const isListed = (doc: Document): boolean => !!inside.get(listed.get(doc) as Window)?.includes(doc);

/**
 * The frames found inside a shadow root of each listed document, by that document's window, which
 * no walk of windows reaches, so each walk takes them as frames of that window.
 */
const shadowFrames = new WeakMap<Window, Set<Window>>();

/**
 * The frames a window holds: those its window tree reaches and those found inside a shadow root of
 * its document that still sit in one there and still show a document of the page's origin.
 */
const framesOf = function* (win: Window): Generator<Window> {
    for (let index = 0; index < win.length; index += 1) yield win[index] as Window;
    for (const frame of shadowFrames.get(win) ?? [])
        if (shadowHolder(frame) === docIn(win)) yield frame;
        else shadowFrames.get(win)?.delete(frame);
};

/** Keeps a frame found inside a shadow root of a listed document among that document's frames. */
const keepShadowed = (win: Window) => {
    const holder = shadowHolder(win);
    const at = holder && isListed(holder) && holder.defaultView;
    if (at) shadowFrames.set(at, (shadowFrames.get(at) ?? new Set()).add(win));
};

/** The document whose shadow root holds the frame of a window of the page's origin, if one does. */
const shadowHolder = (win: Window): Document | null | undefined =>
    docIn(win) &&
    (win.frameElement?.getRootNode() as Partial<ShadowRoot> | undefined)?.host?.ownerDocument;

/** How many times a read has walked an embed again, so following focus knows it did. */
let rewalks = 0;

/** The last document an embed lists that has focus. */
const focusedIn = (embed: Window): Document | undefined =>
    inside.get(embed)?.findLast((doc) => doc.hasFocus());

/**
 * Whether the kit reads and hears the document of the page's origin a frame shows: any outside
 * every embed, and inside one only a document a walk listed.
 */
const reads = (frame: Element, doc: Document | null): boolean =>
    !!doc && (isListed(doc) || !listed.has(frame.ownerDocument));

/** Walks an embed from its top by the rule above, hearing and listing what it finds. */
const hearEmbed = (embed: Window) => {
    const found: Document[] = [];
    inside.set(embed, found);
    let left = WALK_WINDOWS;
    let level = [embed];
    for (let depth = WALK_DEPTH; depth > 0; depth -= 1) {
        const below: Window[] = [];
        for (const at of level)
            for (const child of framesOf(at)) {
                if (!left--) return;
                const doc = docIn(child);
                if (doc) list(doc, embed);
                below.push(child);
            }
        level = below;
    }
};

/** Hears a document of the page's origin inside an embed and lists it there. */
const list = (doc: Document, embed: Window) => {
    hear(doc);
    listed.set(doc, embed);
    inside.get(embed)?.push(doc);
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
 * page and every frame of its own origin in its window tree outside every embed are heard as they
 * are found, at any depth, an object and a frame element as an iframe is, while an embed it meets
 * is walked by the rule of the limits. A window inside an embed walks that whole embed again, found
 * by the embed that listed the window's document, the page it replaces or its parent's, or by
 * climbing to the highest window of another origin above it, as for a page inside a frame of
 * another origin.
 * A frame inside a shadow root of a listed document, which no walk of windows reaches, is kept
 * among that document's frames as focus is followed into it, so this walk and every later one take
 * it in.
 */
const sweep = (win: Window | null | undefined, was?: Document | null) => {
    if (!win) return;
    const doc = docIn(win);
    const embed = embedOf(win, was ?? doc);
    if (embed) {
        if (doc && !isListed(doc)) keepShadowed(win);
        hearEmbed(embed);
    } else if (doc) {
        hear(doc);
        for (let index = 0; index < win.length; index += 1) sweep(win[index]);
    }
};

/**
 * The embed a window showing the document given sits in: the one that listed its document or its
 * parent's, or else the highest window of another origin from it up to below the page's.
 */
const embedOf = (win: Window, doc: Document | null): Window | undefined => {
    let embed = listed.get(doc as Document) ?? listed.get(docIn(win.parent) as Document);
    for (let at = embed ? null : win, shown = doc; at && at !== window && at.parent !== at;) {
        if (!shown) embed = at;
        // A frame taken from the page mid-event has no parent.
        at = (at as { parent: Window | null }).parent;
        shown = docIn(at);
    }
    return embed;
};

/**
 * Hears a frame's document and the document of each frame around it, out to the page, and returns
 * whether any of those frames sits in a shadow root, where the walk of the window tree misses it.
 */
const hearOut = (inner: Document): boolean => {
    let missed = false;
    for (let doc: Document | undefined = inner; doc && doc !== document;) {
        // A listed document's embed was walked as it was listed, though it may have lost its
        // listeners since, as `open()` takes them.
        if (isListed(doc)) hear(doc);
        else sweep(doc.defaultView);
        // Read only where the document around it can be, since WebKit throws on reading the frame
        // of a window whose parent is of another origin, where the HTML standard gives null.
        const frame: Element | null | undefined =
            docIn(doc.defaultView?.parent) && doc.defaultView?.frameElement;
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
 * page has focus, and the press is cleared. That is told from what the kit heard before following
 * focus hears the frame, so a frame not heard as focus entered it clears the press too, as does a
 * read that had to walk an embed again to find focus. Where it ends on an element of the window
 * that lost focus that is no body, as a closed shadow root's host is, the press is cleared a task
 * later if the page still has focus, since a browser may still say it has focus during the blur
 * that leaves the window. Returns whether it is done.
 */
const follow = (from: Window, count: number, late: boolean): boolean => {
    const walks = rewalks;
    const at = deepActive();
    if (!at) return true;
    const own = at.ownerDocument;
    const inner = (at as Partial<HTMLIFrameElement>).contentWindow;
    const shows = inner !== undefined;
    const unheard = rewalks !== walks || (shows && !reads(at, docIn(inner)));
    if (shows) sweep(inner);
    if (unheard && document.hasFocus()) clear();
    if (!shows) {
        if (own.defaultView !== from) {
            if (hearOut(own) && late && inputs === count) clear();
        } else if (at.localName === 'body') return false;
        else
            setTimeout(() => {
                if (document.hasFocus()) clear();
            });
    }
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
 * already, and a next page of another origin, which shows no document, clears the press where
 * focus, with the page's, still reads as that frame, or as a frame around it where the page it
 * replaced held focus as it went, since a read inside an embed stops at the deepest frame it can
 * still enter. Such a next page inside an embed walks the embed again first, as a next page of the
 * page's origin does, so the document it left, which Firefox still says has focus, is no longer
 * read. A read that finds the old document still there leaves the next page to its load.
 */
const next = (event: Event) => {
    const win = event.currentTarget as Window;
    const old = docIn(win);
    const held = old?.hasFocus();
    setTimeout(() => {
        const doc = docIn(win);
        if (win.closed || doc === old) return;
        // Walked again either way, so a document a frame inside an embed left is no longer read,
        // which Firefox still says has focus.
        sweep(win, old);
        if (!doc && document.hasFocus()) {
            const at = (deepActive() as Partial<HTMLIFrameElement> | null)?.contentWindow;
            // The frame itself clears as it always did, and a frame around it only where the frame
            // held focus as its page went, so the climb goes on past it only then. The null check
            // is defensive, since the closed check above runs first in the same task, and a parent
            // reads null only once the frame's context is gone.
            for (
                let up: Window | null = win;
                up && up !== window && up.parent !== up;
                up = held ? (up as { parent: Window | null }).parent : null
            )
                if (up === at) clear();
        }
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
