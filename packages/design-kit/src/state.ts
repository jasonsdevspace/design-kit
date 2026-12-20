import { readIn, shadowOf } from './find.js';

/*
 * The state the parts of the controls share, held once for a page however its bundler splits them:
 * how many times the page has gone out of sight or come back, the focus the kit last handed back,
 * what the browser hands focus back to as each dialog closes, the forms the kit checks with the
 * steppers in them, and the one reader of focus from the page down. As it loads it adds one
 * listener, for the page going out of sight or coming back, so the package names it in
 * `sideEffects`. The presses a view's arrival takes focus for are held apart, in the module that
 * hears them, so a page that never asks for arrival focus adds none of their listeners. A plain
 * value is written only here, and what another module writes is held in an object or a map. No
 * entry of the package names this module, so a page imports it only through `./controls` or a
 * hook.
 */

/**
 * How many times the page has gone out of sight or come back, the rule for which request is
 * dropped. A browser runs no frame while the page is out of sight, so a request that sees this
 * change before its frame was waiting while the visitor was away, and is dropped so focus does not
 * jump when they come back. The page is told it is going before it stops drawing, so a request
 * whose frame the browser runs on the way back, before it tells the page, is dropped too.
 */
export let sightChanges = 0;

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
 * moved on. It sits here, in the state, so the module that hears presses reads focus by the one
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
    ((active && shadowOf(active)) ?? closed?.get(active as Element))?.activeElement ??
    docIn((active as Partial<HTMLIFrameElement> | null)?.contentWindow)?.activeElement;

// The one thing the module does as it loads, in a page, so a request made before the page went out
// of sight is known: it counts each time the page goes out of sight or comes back, and nothing
// else.
if (typeof document !== 'undefined')
    document.addEventListener('visibilitychange', () => {
        sightChanges += 1;
    });

/** The element design-kit last handed focus back to as a piece closed or left, and when. */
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

/** A form design-kit checks, with its attaches and the marks they set on fields not in error. */
export type CheckedForm = {
    readonly checkers: Checker[];
    readonly marks: Set<Element>;
    readonly stop: () => void;
};

/** The forms design-kit checks, each once however many of its parts are attached. */
export const checkedForms = new WeakMap<HTMLFormElement, CheckedForm>();

/**
 * What each attached stepper does as its form refuses it or is reset, by its value: it takes back
 * its own words not yet said, so the form's message is the one message, and shows its own error.
 */
export const formSteppers = new WeakMap<Element, (reset: boolean) => void>();
