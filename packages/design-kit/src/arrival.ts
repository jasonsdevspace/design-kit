import { drawnBefore } from './find.js';
import type { FocusTarget, MoveFocusOptions } from './focus.js';
import { inputs, press } from './presses.js';
import { type Asked, askedNow, land, live, placeOf } from './request.js';
import { docIn } from './state.js';
import { teardown } from './teardown.js';

/*
 * A view's request to take focus as it arrives, `focusOnArrival`, and the press it answers. It is
 * the one module that reads the presses, so importing it starts their listeners, and a page that
 * moves focus only after a change, or keeps only a status line, never adds them. A press made
 * before this module loads is not heard, so a page that loads its arrival views in a later chunk
 * imports this module, or the hook over it, in its first. No entry of the package names this
 * module, so a page imports it only through `./controls` or a hook.
 */

/** How long a press may wait for the view it brings, in milliseconds, as one a slow load brings. */
const PRESS_LIVES = 5000;

/**
 * Whether the visitor's last press still waits for the view it brings, made in a document whose
 * window shows no other, so a press in a frame that has since gone on to another page brings no
 * focus, as the visitor is on that page now, while one in a frame the press took from the page
 * still does.
 */
const pressFresh = (): boolean => {
    const view = press.on?.ownerDocument.defaultView;
    return (
        press.at !== null &&
        performance.now() - press.at <= PRESS_LIVES &&
        (!view || docIn(view) === press.on?.ownerDocument)
    );
};

/**
 * The control the visitor's waiting press was made on, inside a closed shadow root the kit hears
 * too, or none, so a view that press draws for the first time reads where focus was through it
 * before anything in the view can take focus.
 */
export const pressedNear = (): Element | null => (pressFresh() ? press.on : null);

/**
 * How a view asks to take focus as it arrives. An arrival always scrolls to where it puts focus,
 * since a new view with focus out of sight leaves a keyboard visitor with no focus to see.
 */
export type ArrivalOptions = Omit<MoveFocusOptions, 'preventScroll'> & {
    /**
     * Whether the view was drawn before and changed on a press of the page's, as a round that moves
     * on, so it takes focus whatever the visitor's last input was, and spends the press.
     */
    readonly changed?: boolean | undefined;
};

/** A view asking to take focus for a press. */
type Arrival = {
    readonly heading: FocusTarget;
    readonly fallbacks: readonly FocusTarget[] | undefined;
    /**
     * When the view asked and where focus was, so one asked before the page went out of sight
     * lands nothing.
     */
    readonly asked: Asked;
    /** Calls the view's request off, and lets go of the signal it was given. */
    readonly stop: () => void;
};
/** The views asking for the press now being answered, landed together in one frame. */
let arriving: {
    readonly views: Set<Arrival>;
    readonly frame: number;
    readonly at: number;
    readonly press: { readonly at: number | null; readonly on: Element | null };
} | null = null;

/**
 * Moves focus to a view's heading as it is first drawn, as `moveFocus` does, where the visitor's
 * last input, on the page or inside a frame of its own origin, was a press on a button or a link,
 * or a submit, in the last five seconds that no view has taken focus for, and returns what calls it
 * off. A view drawn as the page first draws takes nothing, nor one drawn after a key that moves or
 * types, such as Tab or an arrow along a row of tabs, after a press on nothing, on a control that
 * is off or in a row of tabs, or long after the press, as one a poll brings. Views first drawn for
 * the same press land together in one frame, and the one first in the page takes focus, so a view's
 * title is heard before a section of it. A request called off before it lands hands its press back
 * where no input has come since, so a view asked for again, as React asks again in development,
 * takes focus. A view already drawn that changed on a press asks with `changed`, so it takes focus
 * whatever the last input was, lands with the views first drawn for the same press, and spends the
 * press. Its `signal` calls the request off as the function it returns does, a microtask after it
 * aborts, as `moveFocus` has it, and a signal already aborted asks for nothing and leaves the press
 * for another view. A view is dropped as a request to `moveFocus` is, and one asked once the page
 * is back in sight lands without the views asked before it went.
 */
export const focusOnArrival = (
    heading: FocusTarget,
    options: ArrivalOptions = {}
): (() => void) => {
    // Read before the press, so a signal already aborted spends none.
    if (options.signal?.aborted) return () => undefined;
    if (!arriving) {
        if (!pressFresh() && !options.changed) return () => undefined;
        const pressed = { at: press.at, on: press.on };
        press.at = null;
        press.on = null;
        const views = new Set<Arrival>();
        const frame = window.requestAnimationFrame(() => {
            arriving = null;
            // Stopped as they land, so a signal the page keeps for longer holds nothing of a view.
            const asked = [...views];
            for (const view of asked) view.stop();
            // A view asked since the page went out of sight or came back lands without the others.
            const asking = asked.filter((view) => live(view.asked));
            const places = asking.flatMap((view) => {
                const place = placeOf(view.heading, view.asked.page ?? view.asked.from);
                return place?.isConnected ? [{ view, place }] : [];
            });
            // In the order the page draws them, through shadow roots, since the browser orders nodes
            // of different trees as it chooses.
            places.sort((one, other) => (drawnBefore(one.place, other.place) ? -1 : 1));
            const [first] = places;
            if (first) land(first.place, first.view.fallbacks, first.view.asked);
            else {
                // No heading is there to take focus, so the first view asked goes by its fallbacks.
                const [view] = asking;
                if (view) land(view.heading, view.fallbacks, view.asked);
            }
        });
        arriving = { views, frame, at: inputs, press: pressed };
    }
    const batch = arriving;
    const down = teardown(options.signal);
    const view: Arrival = {
        heading,
        fallbacks: options.fallbacks,
        asked: askedNow(options.from),
        stop: down.stop,
    };
    batch.views.add(view);
    down.add(() => {
        batch.views.delete(view);
        if (batch.views.size > 0 || arriving !== batch) return;
        window.cancelAnimationFrame(batch.frame);
        arriving = null;
        if (inputs === batch.at) {
            press.at = batch.press.at;
            press.on = batch.press.on;
        }
    });
    return down.stop;
};
