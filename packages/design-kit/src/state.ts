import { frameOf, isElement, isOff, readIn } from './find.js';

/*
 * The state the parts of the controls share, held once for a page however its bundler splits them:
 * the visitor's last press and how many inputs they have made, how many times the page has gone out
 * of sight or come back, the focus the kit last handed back, what the browser hands focus back to
 * as each dialog closes, and the forms the kit checks with the steppers in them. It is the one
 * module of the controls that does something as it loads, adding the listeners that note inputs on
 * the page, focus entering a frame and the page going out of sight, so the package names it in
 * `sideEffects`. A plain value is written only here, and what another module writes is held in an
 * object or a map. No entry of the package names this module, so a page imports it only through
 * `./controls`.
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
 * origin that holds a piece, so a press handed back is not handed back over a later one. A press is
 * any click or submit, a script's among them, so a page's own `click()` and a test's count. A key
 * that moves or types clears it, so a Tab, an arrow along a row of tabs or typing in a field leaves
 * none, as a click on nothing does, while a pointer going down to scroll leaves it. A press on a
 * control that is off or in a row of tabs counts for nothing, since an off control only says why it
 * is off and a tab keeps focus as its panel changes, and Enter or Space on a control a page makes a
 * button or a link by its role counts, since no click follows them. The press keeps the control it
 * was made on, inside a closed shadow root the kit hears too, so a view it brings reads where focus
 * was through it.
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
    for (const node of event.composedPath()) hearOpenRoot(node);
};

/** The document a window shows, where it is of the page's own origin. */
export const docIn = (win: Window | null | undefined): Document | null => readIn(win, 'document');

/**
 * What has focus, read from the page down: followed into each shadow root that holds it, and into
 * each frame of the page's own origin that has it, an object showing a document among them, to the
 * control focused inside the frame or to the frame's body where nothing is. A frame of another
 * origin shows nothing inside, so focus there reads as the frame, as the page reads it, and a
 * closed shadow root as its host, unless it is among the closed roots given, by their hosts, which
 * the focus module passes for a piece drawn inside one. A frame's own record is read only while
 * focus is in the frame, so a control it last focused is never taken for focus once a visitor has
 * moved on. It sits here, beside the presses, so the module that hears them reads focus by the one
 * reader without the rest of the focus module.
 */
export const deepActive = (closed?: ReadonlyMap<Element, ShadowRoot>): Element | null => {
    let active = document.activeElement;
    for (let next; (next = beneath(active, closed));) active = next;
    return active;
};

/**
 * What has focus one level beneath an element that holds it: inside its shadow root, an open one or
 * a closed one around the reader's node, or inside the frame of the page's origin it shows.
 */
const beneath = (
    active: Element | null,
    closed?: ReadonlyMap<Element, ShadowRoot>
): Element | null | undefined =>
    // The closed roots are kept by their hosts, never null, so no root is found for no element.
    (active?.shadowRoot ?? closed?.get(active as Element))?.activeElement ??
    docIn((active as Partial<HTMLIFrameElement> | null)?.contentWindow)?.activeElement;

/** How many attached pieces hold each document of a frame, which is heard while one does. */
const holders = new Map<Document, number>();

/**
 * Hears the inputs made in a document, or stops, so a press or a key inside it counts as one on the
 * page does, and focus entering an open shadow root in it hears the root's submits. A frame's
 * document hears focus leaving a control in it too, and its window its blur, which the page's window
 * never sees when focus goes on from the frame into a frame inside it, the window's blur where the
 * frame's body had focus, as Safari leaves it after a press on a button.
 */
const hear = (doc: Document, on = true) => {
    const how = on ? 'addEventListener' : 'removeEventListener';
    for (const type of ['keydown', 'click', 'submit']) doc[how](type, heard, true);
    doc[how]('focusin', hearOpen, true);
    if (doc === document) return;
    doc[how]('focusout', entered, true);
    doc.defaultView?.[how]('blur', entered);
};

/**
 * Hears each open shadow root around what has focus in a document, since focus that entered a root
 * before the document was heard sent no event the kit could hear.
 */
const hearOpenFocused = (doc: Document) => {
    for (let at = doc.activeElement; at?.shadowRoot; at = at.shadowRoot.activeElement)
        hearOpenRoot(at.shadowRoot);
};

/** Lets go of each held document whose frame left the page without a takedown. */
const letGo = () => {
    for (const [doc] of holders)
        if (!doc.defaultView) {
            holders.delete(doc);
            hear(doc, false);
        }
};

/**
 * Hears the document of the page's origin a piece is attached in, and each document around it out
 * to the page, while the piece is held, as React Aria hears a window only once a component asks
 * from it, and returns what lets go of them. A frame holding no piece is not heard, so a press in
 * it counts for nothing on the page, and focus entering it clears a standing press. Nor is a
 * document whose frames do not reach the page, as one inside a frame of another origin, which the
 * kit neither reads nor hears. The DOM ignores a listener added again, so a document written anew
 * with `open()`, which loses its listeners, is heard again as the next piece is attached in it, and
 * a document whose frame left the page without a takedown is let go as the next piece is attached
 * or focus is next followed, so it keeps nothing of the kit's.
 */
export const hearIn = (node: unknown): (() => void) => {
    letGo();
    const docs: Document[] = [];
    let doc = (node as Partial<Node> | null | undefined)?.ownerDocument;
    for (; doc?.defaultView && doc !== document; doc = frameOf(doc)?.ownerDocument) docs.push(doc);
    // Read only once a document was found, since a module run with no page has no `document`.
    if (docs[0] && doc !== document) docs.length = 0;
    for (const held of docs) {
        if (!holders.has(held)) hearOpenFocused(held);
        holders.set(held, (holders.get(held) ?? 0) + 1);
        hear(held);
    }
    return () => {
        for (const held of docs) {
            const left = (holders.get(held) ?? 1) - 1;
            if (left) holders.set(held, left);
            else {
                holders.delete(held);
                hear(held, false);
                // An input there goes unheard from now on, so a press made there or standing while
                // focus is there is cleared.
                if (press.on?.ownerDocument === held || held.hasFocus()) clear();
            }
        }
    };
};

/**
 * Focus leaving the page's window, or a control of a held frame, while the page keeps focus, as it
 * moves into a frame. Focus is read a microtask after, so a click that follows at once finds the
 * press cleared. Where it reads as a frame the kit cannot read into, one of another origin, a press
 * still standing is cleared, and where no input has been heard since, so is one where focus reads
 * as anything inside a frame whose document no piece holds, since an input there goes unheard.
 * Where focus left the page's window and still reads as on the page, which Firefox gives as the body
 * during the blur, it is read again a task later, once the browser no longer says the page has focus
 * where focus has left the browser window. Then an element of the page other than its body, as the
 * host of a closed shadow root a frame sits in, clears the press. Focus that left a control of a
 * held frame reads as that frame's body until the move is done, so it is read again a task later
 * too.
 */
const entered = (event: Event) => {
    const count = inputs;
    const page = event.currentTarget === window;
    const follow = (late: boolean) => {
        letGo();
        const at = deepActive();
        if (!at || !document.hasFocus()) return;
        const doc = at.ownerDocument;
        if ((at as Partial<HTMLIFrameElement>).contentWindow !== undefined) clear();
        else if (inputs === count) {
            if (doc !== document && !holders.has(doc)) clear();
            else if (late) {
                if (doc === document && at !== document.body) clear();
            } else if (doc === document ? page : at === doc.body)
                setTimeout(() => {
                    follow(true);
                });
        }
    };
    queueMicrotask(() => {
        follow(false);
    });
};

// The one thing the module does as it loads, in a page, so the press that brings a page's first
// view is heard and a request made before the page went out of sight is known. It notes inputs on
// the page and focus entering a frame, focus entering an open shadow root, by a listener for focus
// coming in, so the root's submits are heard, the open shadow roots focus was already in as the
// module loaded, since focus that entered one before sent no event the kit could hear, and each
// time the page goes out of sight or comes back, and nothing else.
if (typeof document !== 'undefined') {
    hear(document);
    window.addEventListener('blur', entered);
    hearOpenFocused(document);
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
