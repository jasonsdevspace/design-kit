import { drawnBefore, viewOf } from './find.js';
import { type FocusTarget, liftedFor, type MoveFocusOptions, seen, seenNow } from './focus.js';
import { inputs, press } from './presses.js';
import { type Asked, askedNow, focusWas, freeFor, land, live, placeOf } from './request.js';
import { docIn } from './state.js';
import { teardown } from './teardown.js';

/*
 * A view's request to take focus as it arrives, `focusOnArrival`, and the press it answers. It
 * reads the presses, whose listeners start once this module, the hook over it or the
 * `./arrival-presses` entry loads, so a page that moves focus only after a change, or keeps only a
 * status line, never adds them. A press made before the presses load is not heard, so a page that
 * loads its arrival views in a later chunk imports the `./arrival-presses` entry in its first. No entry of the package names this module, so
 * a page imports it only through `./controls` or a hook.
 */

/**
 * How long a press may wait for the view it brings with focus still on a control, in milliseconds,
 * as one a slow load brings, since a screen reader's cursor may have moved on without moving focus.
 */
const PRESS_LIVES = 5000;

/**
 * Whether focus has fallen to the page's body, in the press's own document, from the place the
 * visitor's last press left it, the control pressed or the place a press handed on to focused, as
 * the view drawn in its place: one that began with that place still on the page, read as `from`,
 * and that place gone now, compared as a request compares it.
 */
const fallenFrom = (from: Element | null): boolean => {
    const { on } = press;
    const doc = from?.ownerDocument ?? document;
    return (
        !seenNow(on?.ownerDocument) &&
        !on?.isConnected &&
        !!from &&
        seen(liftedFor(on, from), doc) === seen(from, doc)
    );
};

/**
 * The control the visitor's standing press was made on, inside a closed shadow root design-kit
 * hears too, or none, so a view that press draws for the first time reads where focus was through
 * it before anything in the view can take focus. A press stands while no input has come since, made
 * in a document whose window shows no other, so a press in a frame that has since gone on to
 * another page brings no focus, as the visitor is on that page now, while one in a frame the press
 * took from the page still does.
 */
export const pressedNear = (): Element | null => {
    const { on } = press;
    const view = on && viewOf(on.ownerDocument);
    return press.at !== null &&
        inputs === press.inputs &&
        (!view || docIn(view) === on.ownerDocument)
        ? on
        : null;
};

/**
 * Whether the visitor's last press still stands for a view asked with focus where it was given,
 * with focus still free, as a request judges it, against where focus was at the press. Back or
 * Forward, which a browser with the Navigation API names, stands as any press does, for a view
 * whose key changed. Focus on a control stands for five seconds, and focus fallen to the page's
 * body at any delay for a view drawn in place of the control pressed. A file chosen stands only
 * once focus has fallen from its field, since a field that stays is a setting, as a select is, and
 * a press handed on to where focus landed only once focus has fallen from there.
 */
const pressStands = (from: Element | null): boolean => {
    const on = pressedNear();
    const { at, was } = press;
    const fallen = fallenFrom(from);
    return (
        !!on &&
        at !== null &&
        (on.matches('input[type="file"]') || !was
            ? fallen
            : fallen || performance.now() - at <= PRESS_LIVES) &&
        !!freeFor({ ...focusWas(was), at })
    );
};

/**
 * How a view asks to take focus as it arrives. An arrival always scrolls to where it puts focus,
 * since a new view with focus out of sight leaves a keyboard visitor with no focus to see.
 */
export type ArrivalOptions = Omit<MoveFocusOptions, 'preventScroll'> & {
    /**
     * Whether the view was drawn before and its key changed, as a round that moves on, which a
     * press brings, or Back or Forward, which bring focus to no view they draw for the first time.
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
    readonly press: typeof press;
} | null = null;

/**
 * Moves focus to a view's heading as it arrives, as `moveFocus` does, for the visitor's last press,
 * on the page or inside a frame of its own origin, on a button or a link, a submit, a file chosen
 * in a field the view removes or files dropped, that no view has taken focus for, and returns what
 * calls it off. The press stands while no input has come since and focus is still free against
 * where it was at the press: on the control pressed, on the page's body, or where design-kit handed
 * it back, so focus the visitor or a script moved while the view loaded stays where it is. It
 * stands for five seconds with focus on a control, as a reading cursor moves without moving focus,
 * and at any delay with focus fallen to the body for a view drawn in place of the control pressed,
 * one that began with it still on the page. A view drawn as the page first draws takes nothing, nor
 * one drawn after a key that moves or types, such as Tab or an arrow along a row of tabs, after a
 * press on nothing, on a control that is off or in a row of tabs, or long after the press, as one a
 * poll brings. Views drawn for the same press land together in one frame, and the one first in the
 * page takes focus, so a view's title is heard before a section of it. The press then goes on to
 * where focus landed, so a view drawn in place of one that took focus, as results drawn in place of
 * a loading view, takes focus once focus falls from there to the body, at any delay, where it began
 * with that place still on the page, while one drawn beside it, as a section that loads into a
 * panel, leaves focus on the panel's heading. A request called off before it lands hands its press
 * back where no input has come since, so a view asked for again, as React asks again in
 * development, takes focus. A view already drawn whose key changed asks with `changed`, so Back and
 * Forward, which count as a press, in a browser with the Navigation API, until the first views they
 * bring ask, or else for as long as any press stands, bring it focus too. Its `signal` calls the
 * request off as the function it returns does, a microtask after it aborts, as `moveFocus` has it,
 * and a signal already aborted asks for nothing and leaves the press for another view. A view is
 * dropped as a request to `moveFocus` is, and one asked once the page is back in sight lands
 * without the views asked before it went.
 */
export const focusOnArrival = (
    heading: FocusTarget,
    options: ArrivalOptions = {}
): (() => void) => {
    // Read before the press, so a signal already aborted spends none.
    if (options.signal?.aborted) return () => undefined;
    const asked = askedNow(options.from);
    if (!arriving) {
        if (!pressStands(asked.from)) return () => undefined;
        const pressed = { ...press };
        const at = inputs;
        // Spent, and its control let go, so a frame let go of later clears nothing it was made in.
        press.at = press.on = null;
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
            // No heading is there to take focus, so the first view asked goes by its fallbacks.
            const [view] = asking;
            const took = first
                ? land(first.place, first.view.fallbacks, first.view.asked)
                : !!view && land(view.heading, view.fallbacks, view.asked);
            // Where no input has come since, the press goes on to where focus landed, read into a
            // closed shadow root there, for a view drawn in its place, but for Back or Forward.
            if (took && inputs === at && !pressed.back) {
                press.at = pressed.at;
                press.on = focusWas(undefined, first?.place).from;
                press.was = null;
            }
        });
        arriving = { views, frame, at, press: pressed };
    }
    // A view first drawn opens Back or Forward's views, so it spends them, but never joins them.
    if (arriving.press.back && !options.changed) return () => undefined;
    const batch = arriving;
    const down = teardown(options.signal);
    const view: Arrival = {
        heading,
        fallbacks: options.fallbacks,
        asked,
        stop: down.stop,
    };
    batch.views.add(view);
    down.add(() => {
        batch.views.delete(view);
        if (batch.views.size > 0 || arriving !== batch) return;
        window.cancelAnimationFrame(batch.frame);
        arriving = null;
        if (inputs === batch.at) Object.assign(press, batch.press);
    });
    return down.stop;
};
