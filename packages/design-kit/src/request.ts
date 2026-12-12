import { byIdOutward, isOff, rootOf } from './find.js';
import {
    deepActive,
    type FocusTarget,
    focusWalk,
    holds,
    homeOf,
    isBlank,
    keepTaken,
    liftedFor,
    mayHandBack,
    type MoveFocusOptions,
    seen,
    seenNow,
} from './focus.js';
import { docIn, handed, restoring, sightChanges } from './state.js';
import { teardown } from './teardown.js';

/*
 * A page's requests to move focus once a change is drawn, which land in a frame where focus is
 * still free, and drop where the page went out of sight: `moveFocus` and `moveFocusOut` here, and
 * the landing `focusOnArrival` shares, which the arrival module holds with the presses it answers.
 * The form refuses through `moveFocus` too. No entry of the package names this module, so a page
 * imports it only through `./controls` or a hook.
 */

/** The walk a request finds an id by, given again for the React hooks, which import this module. */
export { byIdOutward };

/**
 * A place to focus, or nothing where it is an id with no element yet or a control marked off. An id
 * is looked for in the root of the element given, as where focus was when it was asked for, then in
 * each root around it out to that element's document.
 */
export const placeOf = (target: FocusTarget, near?: Node | null): Element | null => {
    const place =
        typeof target === 'string'
            ? byIdOutward(near, target)
            : typeof target === 'function'
              ? target()
              : (target ?? null);
    return place && !isOff(place) ? place : null;
};

/**
 * How late a frame may come before its request is dropped, in milliseconds, a backstop for a frame
 * held back with the page in sight, as a browser holds a frame out of view with no event. It is
 * far past any render, since a render held past it on a page in sight would lose its request and
 * leave focus where a removed control left it, on the page's body.
 */
const STALE = 10_000;

/**
 * Where focus was as a request is asked, both taken from one read at that moment: the element as
 * the deep reader gives it, or the one a page gives as `from`, and the page's view of it through
 * `seen`, which is the frame where focus was inside one. A request compares the element in its own
 * document while that document has a window, else the page's view in the page, and looks an id and
 * its home up from the page's view.
 */
export type FocusWas = { readonly from: Element | null; readonly page: Element | null };

/**
 * Where focus is as a request is asked, or where the page says it was, as a request keeps it, read
 * through the node given, which a piece holds, into each closed shadow root around it.
 */
export const focusWas = (given?: Element | null, near?: Node | null): FocusWas => {
    const from = given === undefined ? deepActive(near) : given;
    return { from, page: seen(from, document) };
};

/**
 * When a request was asked, how many times the page had gone out of sight or come back by then, or
 * NaN, which matches no count, where the page was out of sight as it was asked, and where focus was.
 */
export type Asked = FocusWas & { readonly at: number; readonly sight: number };

/**
 * The moment a request is asked, from where focus is or from the place a page gives. One asked out
 * of sight is dropped whichever comes first as the page comes back, its frame or the event that
 * counts the return.
 */
export const askedNow = (given: Element | null | undefined): Asked => ({
    ...focusWas(given),
    at: performance.now(),
    sight: document.hidden ? NaN : sightChanges,
});

/** Whether a request may still land, in sight and unchanged since it was asked, and in time. */
export const live = (asked: Asked) =>
    !document.hidden && sightChanges === asked.sight && performance.now() - asked.at <= STALE;

/**
 * Whether focus, as the request's view gives it, is still free for the request: nowhere, where it
 * was when the request was asked, or where the kit has handed it back since. A body no one can type
 * in that the view reads as itself, which is only one around the request's document, the page's
 * around a frame, counts as free as the page's own body does, since Chromium drops focus there from
 * a frame the page hides while a request asked inside it waits.
 */
const isFree = (
    now: Element | null,
    view: (element: Element | null) => Element | null,
    was: Element | null,
    at: number
): boolean =>
    !now || isBlank(now) || now === view(was) || (now === view(handed.to) && handed.at >= at);

/**
 * What a request compares focus with, in the document it sits in, as a piece in that document sees
 * focus: where focus was, while its document is still the one its window shows, else the page's
 * view of it, compared in the page's document, for a frame that left the page or loaded another
 * page since. The window is asked for its document, since Firefox still gives the window of a
 * document its frame has left.
 */
const comparedOf = ({ from, page }: FocusWas): Element | null =>
    docIn(from?.ownerDocument.defaultView) === from?.ownerDocument ? from : page;

/**
 * Whether focus is still free for a request asked with focus where it was and at the time given, as
 * `isFree` has it, or on what the browser handed it to as a dialog closed, until the dialog's close
 * is handled: the dialogs whose place it takes where it is free, else nothing. An arrival judges
 * the press it answers by it too, so the two compare focus alike.
 */
export const freeFor = (
    asked: FocusWas & { readonly at: number }
): [HTMLDialogElement, Element][] | null => {
    const { from } = asked;
    const was = comparedOf(asked);
    const doc = was?.ownerDocument ?? document;
    const now = seenNow(doc, from);
    // Each place kept by another reading is lifted out of closed roots the request's own node is
    // not inside, so it compares in the same view as focus read through that node.
    const view = (element: Element | null) => seen(liftedFor(element, from), doc);
    // A dialog taken from the page with no takedown hands nothing back, so its place goes.
    for (const [dialog] of restoring) if (!dialog.isConnected) restoring.delete(dialog);
    // Focus on what had it as a dialog opened is free while that dialog is closed and its close
    // not yet handled, since the browser put it there as the dialog closed. A request that lands
    // takes that place from the dialog, so its close event leaves focus where the request put it.
    const restored = [...restoring].filter(([dialog, to]) => view(to) === now && !dialog.open);
    return isFree(now, view, was, asked.at) || restored[0] ? restored : null;
};

/**
 * Focuses a request's target or a fallback, where focus is still where it was, or where the kit has
 * handed it back since the request was asked, and the request is live, and returns whether it did.
 * Each place from the one at `still` on, where given, is focused without scrolling the page, so 0
 * spares the target and every fallback, and 1 the fallbacks alone. The homes given take the place
 * of those walked from the target or from where focus was.
 */
export const land = (
    target: FocusTarget,
    fallbacks: readonly FocusTarget[] | undefined,
    asked: Asked,
    {
        still,
        homes,
    }: {
        readonly still?: number | undefined;
        readonly homes?: (() => readonly Element[]) | undefined;
    } = {}
): boolean => {
    const restored = live(asked) && freeFor(asked);
    if (!restored) return false;
    const { from, page } = asked;
    const near = page ?? from;
    const place = placeOf(target, near);
    const took = focusWalk(
        [
            place,
            ...(fallbacks ?? []).map((fallback) => placeOf(fallback, near)),
            homes ?? homeOf(place ?? near ?? document.body),
        ],
        still
    );
    if (took) for (const [dialog] of restored) restoring.delete(dialog);
    return took;
};

/**
 * Moves focus to a control once a change is drawn, such as the field a refusal points at or the
 * next player's entry, and returns what calls it off before it lands, as its `signal` does a
 * microtask after it aborts, which is still before the frame the request waits for. It waits for
 * the next frame, so a page that draws the control in answer to the same press or key has drawn it,
 * and finds an id then. A change React draws later, in a transition or behind a suspense, asks from
 * an effect once it is drawn. Where the target is gone from the page, hidden, inert, disabled or
 * off, focus goes to the first fallback that takes it, and then to the app frame's body or the
 * page's main content, by the walk a closing panel hands focus back by, so it does not fall to the
 * page. Focus a visitor has moved since the request is left where they put it: focus is free only
 * while it is where it was when asked, inside a frame of the page's own origin too, on the page's
 * body, on the page's body around a frame the page hides while a request asked inside it waits, or
 * where the kit has handed it back since, as a toast, a dialog or a panel does as it closes and a stepper as it is taken down, or on
 * what the browser hands it to as a dialog closes, until the dialog's close is handled. A request
 * made while the page is out of sight, or before it goes, is dropped, so focus does not jump when
 * the visitor comes back, and so is one whose frame comes more than ten seconds late, while one a
 * long render holds on a page in sight for less still lands. Each request is new, so a control
 * asked for twice is focused twice. Focus scrolls into view where it lands, unless `preventScroll`
 * asks it not to, for the target and every fallback, or for the fallbacks alone.
 */
export const moveFocus = (target: FocusTarget, options: MoveFocusOptions = {}): (() => void) =>
    ask(target, options);

/** What a request made for a part leaving asks besides: its homes, and whether it may land. */
type Out = { readonly homes: () => readonly Element[]; readonly may: () => boolean };

/**
 * The request `moveFocus` makes, which, for a part leaving, lands only where `may` allows, tries
 * the homes given, and keeps the place it lands on as handed back, as a closing panel's does, so a
 * request asked before it lands, a view's arrival for the same press among them, still finds that
 * focus free and takes it.
 */
const ask = (target: FocusTarget, options: MoveFocusOptions, out?: Out): (() => void) => {
    // Aborting calls off a request that has not landed, as the function it returns does, and one
    // already landed is left where it put focus. A signal already aborted asks for nothing.
    if (options.signal?.aborted) return () => undefined;
    const down = teardown(options.signal);
    const asked = askedNow(options.from);
    // Read as the request is asked, so options the page changes before the frame do not change
    // it. Any value but 'fallbacks' is read as focus's own preventScroll reads it.
    const { fallbacks, preventScroll } = options;
    const still = preventScroll === 'fallbacks' ? 1 : preventScroll ? 0 : undefined;
    const frame = window.requestAnimationFrame(() => {
        // Stopped as it lands, so a signal the page keeps for longer holds nothing of the request.
        down.stop();
        if (out && !out.may()) return;
        if (land(target, fallbacks, asked, { still, homes: out?.homes }) && out) keepTaken();
    });
    down.add(() => {
        window.cancelAnimationFrame(frame);
    });
    return down.stop;
};

/** The parts whose `moveFocusOut` request is still waiting, each with what calls it off. */
const leaving = new Set<{ readonly part: Element; readonly stop: () => void }>();

/** Whether an element sits inside another, through slots and shadow roots, as `holds` reads it. */
const within = (inner: Element, outer: Element): boolean => inner !== outer && holds(outer, inner);

/** How `moveFocusOut` scrolls and where it goes when its target does not take focus. */
export type MoveFocusOutOptions = Pick<MoveFocusOptions, 'fallbacks' | 'preventScroll'>;

/**
 * Moves focus out of a part the page is about to take away, such as a drawer as it closes, to the
 * target or else the first fallback that takes it, then the app frame's body or the main content
 * around the part, where focus is inside the part as it is called, through open shadow roots, and
 * returns what calls the request off. Elsewhere it asks nothing and returns a function that does
 * nothing. Call it while the part is still on the page, as `useKeptFocus` does as its component
 * unmounts. The part's root and its homes are read at the call, and ids are looked for and function
 * targets called in that root as the request lands, so a widget finds its own place and never the
 * host page's that shares its id, and a place the same change draws afresh counts. It asks
 * `moveFocus` a task after the second frame, as a kept part's landing waits, so a page's own
 * request or a view's arrival asked in the same task or render, from an effect React runs after the
 * frame too, lands first, and the request lands only where focus is still free and the part has
 * gone or focus has left it. The place it lands on is kept as handed back, as a closing panel's is,
 * so one asked later for the same change still takes it. Name a target and fallbacks outside the
 * part, since its own places go with it.
 */
export const moveFocusOut = (
    part: Element,
    target: FocusTarget,
    options: MoveFocusOutOptions = {}
): (() => void) => {
    if (!mayHandBack(part, false)) return () => undefined;
    // Parts leaving together give the place to the outermost, read while both are on the page.
    for (const other of leaving)
        if (other.part.isConnected && within(part, other.part)) return () => undefined;
    for (const other of leaving)
        if (other.part.isConnected && within(other.part, part)) other.stop();
    // The part's root and homes are read now, while it is on the page, and the target and fallbacks
    // as the request lands, looked up in that root, so a place the same change draws afresh counts.
    const root = rootOf(part);
    const homes = homeOf(part)();
    const place = () => placeOf(target, root);
    const fallbacks = (options.fallbacks ?? []).map((given) => () => placeOf(given, root));
    const from = seenNow(part.ownerDocument, part);
    // It lands only once the part has gone or focus has left it, so a close the page calls off
    // with focus still inside moves nothing.
    const may = () => !part.isConnected || !mayHandBack(part, false);
    const { preventScroll } = options;
    // Asked now, so a page out of sight since, or a wait past the stale limit, drops the request.
    const asked = askedNow(from);
    // Asked a task after the second frame, as a kept part's landing waits, so a request asked in
    // the same task or render, a view's arrival from an effect React runs after the frame among
    // them, lands first and leaves focus taken.
    let frame = 0;
    let timer = 0;
    const waiting = {
        part,
        stop: () => {
            leaving.delete(waiting);
            window.cancelAnimationFrame(frame);
            window.clearTimeout(timer);
        },
    };
    let stop = waiting.stop;
    leaving.add(waiting);
    frame = window.requestAnimationFrame(() => {
        frame = window.requestAnimationFrame(() => {
            timer = window.setTimeout(() => {
                leaving.delete(waiting);
                if (live(asked))
                    stop = ask(
                        place,
                        { fallbacks, from, preventScroll },
                        { homes: () => homes, may }
                    );
            });
        });
    });
    return () => {
        stop();
    };
};
