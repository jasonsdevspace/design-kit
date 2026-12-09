import { type AttachOptions, join, keep, type Kept, teardown } from './teardown.js';

/*
 * A site header's pages, the popover its pages button names. No entry of the package names this
 * module, so a page imports it only through `./controls`.
 */

const attachedButtons = new WeakMap<HTMLButtonElement, Kept<() => void>>();

/**
 * Closes a site header's open pages, the popover its button names, when focus leaves the nav for
 * another part of the page, so Tab past the last page leaves nothing over what it reaches, and when
 * a page is picked, so a site that changes pages without loading closes them too. The popover
 * opens, closes on Escape and on a tap outside with no script, so a page without this keeps every
 * page in reach. Attaching it again before it is taken down attaches it once, and taking it down,
 * by the function it returns or by its `signal`, leaves the popover to the browser alone.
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
    // Found at each event, so a list drawn again is still closed, and read by its state alone, so a
    // list in a frame the page drives is closed too.
    const list = () => button.popoverTargetElement as HTMLElement | null;
    const close = () => {
        if (list()?.matches(':popover-open')) list()?.hidePopover();
    };
    // Focus that goes nowhere, as when the window loses it, leaves the pages open.
    const onFocusOut = (event: FocusEvent) => {
        const to = event.relatedTarget as Node | null;
        if (to && !button.contains(to) && !list()?.contains(to)) close();
    };
    button.addEventListener('focusout', onFocusOut, { signal });
    // Heard on the button's root, its document or the shadow root it sits in, where events inside
    // a widget's shadow root reach with their own targets. The list is read as the event comes, so
    // one drawn again is still heard.
    const root = button.getRootNode() as Document | ShadowRoot;
    root.addEventListener(
        'focusout',
        (event) => {
            if (list()?.contains(event.target as Node)) onFocusOut(event as FocusEvent);
        },
        { signal }
    );
    // A page picked as the page opens it closes the list, and one opened in a new tab or window
    // leaves it open for the next.
    root.addEventListener(
        'click',
        (event) => {
            const {
                target,
                button: key,
                defaultPrevented,
                metaKey,
                ctrlKey,
                shiftKey,
                altKey,
            } = event as MouseEvent;
            if (defaultPrevented || key !== 0 || metaKey || ctrlKey || shiftKey || altKey) return;
            if (list()?.contains(target as Node) && (target as Element).closest('a[href]')) close();
        },
        { signal }
    );
    return keep(attachedButtons, button, down, down.stop);
};
