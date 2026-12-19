import { closeOnLeave, popoverOf } from './leaving.js';
import { type AttachOptions, join, keep, type Kept, teardown } from './teardown.js';

/*
 * The panel that opens under its button. No entry of the package names this module, so a page
 * imports it only through `./controls`.
 */

const attachedPopovers = new WeakMap<HTMLButtonElement, Kept<() => void>>();

/**
 * Closes the panel a button opens under itself when focus moves to something outside both, and
 * gives the button, and a button or a box in the panel, focus as it is pressed, which Safari does
 * not. The browser does the rest with no script: it opens the panel, places it, closes it on
 * Escape and on a press outside, and hands focus back to the button where it is inside. It
 * attaches each button once, and returns what takes it down again, as its `signal` does, which
 * leaves the panel to the browser alone.
 */
export const attachPopover = (button: HTMLButtonElement, options?: AttachOptions): (() => void) => {
    const idle = () => undefined;
    const already = join(attachedPopovers, button, options, idle);
    if (already) return already;
    if (options?.signal?.aborted) return idle;
    const down = teardown(options?.signal);
    const { signal } = down;
    const root = button.getRootNode() as Document | ShadowRoot;
    // Heard on the way down, ahead of the page's own handlers and of the browser opening the panel,
    // so the button is the place focus goes back to, Tab goes from it into the panel, and a box
    // whose press redraws the panel holds focus by then. A press on a label is a press on its box.
    // A box is scrolled clear of the panel's foot, which can cover it while its words still show.
    // Elsewhere the press has focused what it pressed already.
    root.addEventListener(
        'click',
        ({ target }) => {
            const pressed = (target as Element).closest<HTMLElement>('button, input');
            if (pressed && (pressed === button || popoverOf(button)?.contains(pressed)))
                pressed.focus({ preventScroll: pressed === button });
        },
        { capture: true, signal }
    );
    closeOnLeave(button, signal);
    return keep(attachedPopovers, button, down, down.stop);
};
