import { viewOf } from './find.js';

/*
 * What closes a popover as focus leaves it and the button that names it, which the browser leaves
 * to the page, shared by the panel under a button and a site header's pages. No entry of the
 * package names this module, so a page never reaches it.
 */

/** The popover a button names, found at each call, so one drawn again is still closed. */
export const popoverOf = (button: HTMLButtonElement): HTMLElement | null =>
    button.popoverTargetElement as HTMLElement | null;

/**
 * Closes a button's popover where it is open. Focus still in it is let go first, since the browser
 * would hand it back to the button as the popover closes, ahead of the place focus was moving to.
 */
export const closeLeft = (button: HTMLButtonElement): void => {
    const open = popoverOf(button);
    if (!open?.matches(':popover-open')) return;
    const active = (button.getRootNode() as Document | ShadowRoot).activeElement;
    if (active && open.contains(active)) (active as HTMLElement).blur();
    open.hidePopover();
};

/**
 * Closes a button's popover as focus moves from either to another part of the page or a frame in
 * it, until the signal aborts. Focus that goes nowhere the page can name, as when the window loses
 * it, a press lands on plain words or a redraw takes the control away, leaves the popover open.
 */
export const closeOnLeave = (button: HTMLButtonElement, signal: AbortSignal): void => {
    // Heard on the button's root, its document or the shadow root it sits in, where events inside
    // a widget's shadow root reach with their own targets.
    const root = button.getRootNode() as Document | ShadowRoot;
    const ours = (node: Node | null) =>
        !!node && (button.contains(node) || !!popoverOf(button)?.contains(node));
    root.addEventListener(
        'focusout',
        (event) => {
            const to = (event as FocusEvent).relatedTarget as Node | null;
            // A press on the button is the browser's to answer. Safari moves focus off the button as
            // it is pressed, and a popover closed by that would open again on the same press.
            if (button.matches(':active')) return;
            if (to && ours(event.target as Node) && !ours(to)) closeLeft(button);
        },
        { signal }
    );
    // Focus that moved into a frame leaves the frame focused in the page, and focus that left the
    // window leaves the page's focus where it was. Read a task later, since Firefox names the frame
    // a press lands in only then.
    viewOf(button.ownerDocument)?.addEventListener(
        'blur',
        () => {
            setTimeout(() => {
                const active = root.activeElement ?? button.ownerDocument.activeElement;
                if (!signal.aborted && active?.localName === 'iframe' && !ours(active))
                    closeLeft(button);
            });
        },
        { signal }
    );
};
