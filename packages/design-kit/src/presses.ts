import { frameOf, isElement, isOff } from './find.js';
import { deepActive as deepFrom } from './focus.js';
import { hearHeld } from './frames-held.js';
import { deepActive } from './state.js';

/*
 * The presses a view's arrival takes focus for: the visitor's last press and how many inputs they
 * have made, heard on the page, in each frame of the page's own origin a piece is attached in and
 * in each shadow root the kit reads focus through. It adds its listeners as it loads, so the
 * package names it in `sideEffects`, and only the code that asks for focus on arrival imports it,
 * so a page that never asks sends none of it and adds none of its listeners. As it loads it hears
 * each frame and each closed shadow root the pieces already hold, from the registry their teardowns
 * and the focus module write, and is handed those held after. A press made before it loads is not
 * heard. No entry of the package names this module, so a page imports it only through `./controls`
 * or a hook.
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
/**
 * How long after a press, in milliseconds, a fragment navigation is taken for the press's own,
 * far less than a pointer takes to reach the browser's Back.
 */
const MOMENT = 50;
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
 * its type and its target's node type rather than the page's classes, which a frame's are not. A
 * file chosen in a file field and a drop that carries files press too, on the same terms, while any
 * other change or drop, as a select's or a radio's, presses nothing.
 */
const presses = (event: Event): boolean => {
    if (event.type === 'submit') return true;
    // The control itself, inside a shadow root too, where the document hears its host instead.
    const [target] = event.composedPath();
    if (!isElement(target) || target.closest('[role="tablist"]')) return false;
    if (event.type === 'drop')
        return !isOff(target) && !!(event as DragEvent).dataTransfer?.types.includes('Files');
    if (event.type === 'change') return !isOff(target) && target.matches('input[type="file"]');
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
 * The visitor's last press on a button or a link, a submit, a file chosen or files dropped, on the
 * page or inside a frame of its own origin that holds a piece: when it was made, while no view has
 * taken focus for it, the control it was made on, where focus was as it was made, how many inputs
 * the visitor had made once it was counted, and whether it was Back or Forward. A press is any
 * click or submit, a script's among them, so a page's own `click()` and a test's count. Each later
 * input only counts on from it, so a Tab, an arrow along a row of tabs, typing in a field or a
 * click on nothing leaves an input since the press, in every engine, a click on a checkbox Safari
 * gives no focus among them, while a pointer going down to scroll counts nothing. A press on a
 * control that is off or in a row of tabs is only an input, since an off control only says why it
 * is off and a tab keeps focus as its panel changes, and Enter or Space on a control a page makes a
 * button or a link by its role is a press, since no click follows them. The control and where focus
 * was are read inside a closed shadow root the kit hears too, so a view the press brings reads
 * where focus was through it.
 */
export const press: {
    at: number | null;
    on: Element | null;
    was: Element | null;
    inputs: number;
    back: boolean;
} = { at: null, on: null, was: null, inputs: 0, back: false };
export let inputs = 0;
/**
 * Whether Back or Forward's frame is still to come, so a view called off before it hands it back.
 */
export let traversing = false;
/**
 * Notes a press made now on the event's first target as this listener sees it, given that the event
 * presses, once the input is counted.
 */
const pressFor = (event: Event): void => {
    const [target] = event.composedPath();
    if (!isElement(target)) return;
    press.at = performance.now();
    press.on = target;
    press.was = deepFrom(target);
    press.inputs = inputs;
    press.back = false;
};
const heard = (event: Event) => {
    if (event.type !== 'submit') hearOpen(event);
    // A keydown with no key, as autofill sends, is no input of the visitor's.
    const { key } = event as Partial<KeyboardEvent>;
    if (event.type === 'keydown' && typeof key !== 'string') return;
    const pressed = presses(event);
    // A change or a drop that presses nothing was counted by the click or the keys that made it,
    // or was sent by the page.
    if ((event.type === 'change' || event.type === 'drop') && !pressed) return;
    // A key that neither presses, types nor moves counts nothing.
    if (typeof key === 'string' && !pressed && key.length !== 1 && !MOVES.includes(key)) return;
    // Kept only once a closed root is heard, since only a root's listener asks.
    if (closedHeard) counted.add(event);
    inputs += 1;
    if (pressed) pressFor(event);
};

/** The inputs already counted, so one heard on the page and again inside a root counts once. */
const counted = new WeakSet<Event>();

/** Whether the kit hears any closed shadow root yet, set as it hears one. */
let closedHeard = false;

/**
 * Hears an input inside a shadow root the kit hears, after the kit's listener on the document. In a
 * closed root the page saw the input only as made on the root's host, and in an open one it never
 * saw a submit or a file chosen, which do not leave the root. A press on a control in the root is
 * taken as a press, with the control it was made on, and counted where the page did not count it,
 * as for Enter, which is no input on a closed root's host, a submit or a file chosen. Anything else
 * was heard on the page already, and an input aimed at the host itself never reaches the root.
 */
const heardInRoot = (event: Event): void => {
    // An open root inside this one is heard from here, since the page never sees into this root.
    if (event.type !== 'submit') hearOpen(event);
    if (!presses(event)) return;
    if (!counted.has(event)) {
        counted.add(event);
        inputs += 1;
    }
    pressFor(event);
};
/**
 * Counts an input the kit cannot hear, as a key that moves focus counts, so a standing press no
 * longer stands and a focus request called off does not hand it back.
 */
const clear = () => {
    inputs += 1;
};

/**
 * Notes Back or Forward between the entries of the page's document as a press, with focus where it
 * is, since the key or the browser's button that went back sent no press the page heard. It stands
 * only until the next frame or the batch it brings lands, so a view drawn by what the page fetches
 * after takes nothing. A fragment navigation fires the same event in the task of the press that
 * made it, by a link or by a script that sets the fragment as the press is handled, so one with no
 * input and no more than a moment since a press leaves that press as it is, while Back and Forward
 * come in a task of their own, after a key that counts as an input or a pointer that takes longer.
 */
const traversed = () => {
    if (press.at !== null && inputs === press.inputs && performance.now() - press.at < MOMENT)
        return;
    inputs += 1;
    const at = (press.at = performance.now());
    press.on = press.was = deepActive();
    press.inputs = inputs;
    press.back = traversing = true;
    window.requestAnimationFrame(() => {
        traversing = false;
        if (press.at === at) press.at = null;
    });
};

/**
 * The hosts of the shadow roots the kit hears, each once. Unlike a document, which `open()`
 * strips of its listeners, a shadow root keeps them as long as it lives, so a set of the roots
 * heard stays true, and a root that is dropped goes with its host.
 */
const heardHosts = new WeakSet<Element>();

/** Hears a submit and a file chosen inside an open shadow root, once for each root. */
const hearOpenRoot = (node: EventTarget | null | undefined): void => {
    const root = node as Partial<ShadowRoot> | null | undefined;
    if (
        (root as Partial<Node> | null | undefined)?.nodeType !== 11 ||
        !root?.host ||
        root.mode !== 'open' ||
        heardHosts.has(root.host)
    )
        return;
    heardHosts.add(root.host);
    for (const type of ['submit', 'change'])
        (root as ShadowRoot).addEventListener(type, heardInRoot, true);
};

/**
 * Hears a submit and a file chosen inside each open shadow root that focus enters or an input
 * passes through. Neither leaves the root its control is in, while focus entering the root and the
 * key or click that sends a form or opens a file field reach the page first, so the root is heard
 * in time for the submit or the choice that follows, a field a phone fills and that sends its own
 * form among them. Only a form a script submits inside a root focus never entered is not heard.
 */
const hearOpen = (event: Event): void => {
    for (const node of event.composedPath()) hearOpenRoot(node);
};

/**
 * Hears a shadow root the kit reads focus through. A closed root's presses and keys, which the
 * kit's listeners on the document hear only as made on the root's host, are heard on the root
 * itself, with focus entering an open root inside it and the keys and clicks passing through one,
 * so that open root's submits and files chosen are heard too. An open root's submits and files
 * chosen are heard, which never leave it. Only a closed root the kit has read focus through a node
 * in is heard, as only such a root is read into, so a press inside a widget the kit has never read
 * focus in still reaches the page as one on its host.
 */
const hearRoot = (root: ShadowRoot): void => {
    if (root.mode === 'open') {
        hearOpenRoot(root);
        return;
    }
    if (heardHosts.has(root.host)) return;
    heardHosts.add(root.host);
    closedHeard = true;
    for (const type of ['keydown', 'click', 'submit', 'change', 'drop'])
        root.addEventListener(type, heardInRoot, true);
    root.addEventListener('focusin', hearOpen, true);
};

/** How many attached pieces hold each document of a frame, which is heard while one does. */
const holders = new Map<Document, number>();

/**
 * Hears the inputs made in a document, or stops, so a press or a key inside it counts as one on the
 * page does, and focus entering an open shadow root in it hears the root's submits and files
 * chosen. A frame's document hears focus leaving a control in it too, and its window its blur,
 * which the page's window never sees when focus goes on from the frame into a frame inside it, the
 * window's blur where the frame's body had focus, as Safari leaves it after a press on a button.
 */
const hear = (doc: Document, on = true) => {
    const how = on ? 'addEventListener' : 'removeEventListener';
    for (const type of ['keydown', 'click', 'submit', 'change', 'drop'])
        doc[how](type, heard, true);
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
export const hearIn = (node: unknown): (() => void) =>
    hearFrom((node as Partial<Node> | null | undefined)?.ownerDocument);

/** Hears the document given and each document around it out to the page, as `hearIn` has it. */
const hearFrom = (first: Document | null | undefined): (() => void) => {
    letGo();
    const docs: Document[] = [];
    let doc = first;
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

// The one thing the module does as it loads, in a page, so the press that brings a view is heard
// from then on. It notes inputs on the page, focus entering a frame, Back and Forward, focus
// entering an open shadow root, by a listener for focus coming in, so the root's submits and files
// chosen are heard, and the open shadow roots focus was already in as the module loaded, since
// focus that entered one before sent no event the kit could hear. Then it hears the frames and the
// shadow roots the pieces hold.
if (typeof document !== 'undefined') {
    hear(document);
    window.addEventListener('blur', entered);
    window.addEventListener('popstate', traversed, true);
    hearOpenFocused(document);
}
hearHeld({ hold: hearFrom, root: hearRoot });
