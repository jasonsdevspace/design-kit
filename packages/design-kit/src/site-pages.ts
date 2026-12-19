import { closeLeft, closeOnLeave, popoverOf } from './leaving.js';
import { type AttachOptions, join, keep, type Kept, teardown } from './teardown.js';
import { sizeWatch } from './watches.js';

/*
 * A site header's pages, the popover its pages button names. No entry of the package names this
 * module, so a page imports it only through `./controls`.
 */

const attachedButtons = new WeakMap<HTMLButtonElement, Kept<() => void>>();

/**
 * Closes a site header's open pages, the popover its button names, when focus leaves the button and
 * the list for another part of the page or a frame in it, so Tab past the last page leaves nothing
 * over what it reaches, when a page is picked, so a site that changes pages without loading closes
 * them too, and when the button goes out of sight, as when a phone turns, so the list never stays
 * open with no button. The popover opens, closes on Escape and on a tap outside with no script, so
 * a page without this keeps every page in reach. Attaching it again before it is taken down
 * attaches it once, and taking it down, by the function it returns or by its `signal`, leaves the
 * popover to the browser alone.
 */
export const attachSitePages = (
    button: HTMLButtonElement,
    options?: AttachOptions
): (() => void) => {
    const idle = () => undefined;
    // Attached again, even by a signal already aborted, it returns what the first attach did.
    const already = join(attachedButtons, button, options, idle);
    if (already) return already;
    if (options?.signal?.aborted) return idle;
    const down = teardown(options?.signal);
    const { signal } = down;
    const root = button.getRootNode() as Document | ShadowRoot;
    const close = () => {
        closeLeft(button);
    };
    closeOnLeave(button, signal);
    // A page picked closes the list, a site's router that opens it in place included, and one
    // opened in a new tab or window, or saved, leaves it open for the next.
    root.addEventListener(
        'click',
        (event) => {
            const { target, button: key, metaKey, ctrlKey, shiftKey, altKey } = event as MouseEvent;
            const link = (target as Element).closest('a[href]');
            if (key !== 0 || metaKey || ctrlKey || shiftKey || altKey || !link) return;
            const opens = (link as HTMLAnchorElement).target;
            if ((opens && opens !== '_self') || link.hasAttribute('download')) return;
            if (popoverOf(button)?.contains(link)) close();
        },
        { signal }
    );
    // The button drawn no longer, as when a phone turns past the width that shows it, closes the
    // list, which would otherwise stay open with no button to close it.
    const sized = sizeWatch(() => {
        if (!button.getClientRects().length) close();
    });
    sized?.observe(button);
    down.add(() => {
        sized?.disconnect();
    });
    return keep(attachedButtons, button, down, down.stop);
};
