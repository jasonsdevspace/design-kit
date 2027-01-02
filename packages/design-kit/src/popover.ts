import { closeOnLeave, popoverOf } from './leaving.js';
import { type AttachOptions, join, keep, type Kept, teardown } from './teardown.js';

/*
 * The panel that opens under its button. No entry of the package names this module, so a page
 * imports it only through `./controls`.
 */

const attachedPopovers = new WeakMap<HTMLButtonElement, Kept<() => void>>();

/**
 * Closes the panel a button opens under itself when focus moves outside both, and gives the button,
 * and a button or a box in the panel, focus as it is pressed, which Safari does not. Pass the
 * button whose `popovertarget` names the panel, once it is in the page. The browser opens and
 * places the panel, and closes it on Escape and on a press outside, without this. It returns a
 * function that takes it down.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#a-panel-under-its-button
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
    // Elsewhere the press has focused what it pressed already. A page's own click() moves nothing,
    // and neither does Enter in a form's field, which the browser answers with a click on the form's
    // button. A screen reader's press looks the same as that one, so it moves nothing either where
    // focus is in the button's form already.
    root.addEventListener(
        'click',
        (event) => {
            const { target, isTrusted, detail } = event as MouseEvent;
            const pressed = (target as Element).closest<HTMLButtonElement | HTMLInputElement>(
                'button, input'
            );
            if (
                isTrusted &&
                pressed &&
                (pressed === button || popoverOf(button)?.contains(pressed)) &&
                (detail || pressed.type !== 'submit' || !pressed.form?.contains(root.activeElement))
            )
                pressed.focus({ preventScroll: pressed === button });
        },
        { capture: true, signal }
    );
    // The browser hands focus back only from the first popover open in a stack, so a panel opened
    // inside another, as a tool's panel in a toolbar's sheet, would drop focus on the page's body
    // as it closes. Closed with focus in it, it hands focus to its button where focus is still in
    // it or on the body. A shadow root knows no focus outside it, so that is read from the
    // document, and the page's own move of focus is left where it landed. So is a press outside,
    // which a touch screen closes the panel on before it moves focus, so it is told by the press.
    let held = false;
    let outside = false;
    root.addEventListener(
        'pointerdown',
        ({ target }) => {
            outside = target !== button && !popoverOf(button)?.contains(target as Node);
        },
        { capture: true, signal }
    );
    const closing = (event: Event) => {
        const panel = event.target as HTMLElement;
        if (panel !== popoverOf(button)) return;
        const at = root.activeElement ?? button.ownerDocument.activeElement;
        if ((event as ToggleEvent).newState === 'open') outside = false;
        else if (event.type === 'beforetoggle') held = !outside && panel.contains(at);
        else if (held && (at === button.ownerDocument.body || panel.contains(at))) button.focus();
    };
    root.addEventListener('beforetoggle', closing, { capture: true, signal });
    root.addEventListener('toggle', closing, { capture: true, signal });
    closeOnLeave(button, signal);
    return keep(attachedPopovers, button, down, down.stop);
};
