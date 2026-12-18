import { viewOf } from './find.js';
import { type AttachOptions, join, keep, type Kept, teardown } from './teardown.js';
import { sizeWatch } from './watches.js';

/*
 * A pinned site header's height, written on the root, where the tokens read it for what scrolls
 * into view and for --dk-sticky-top. No entry of the package names this module, so a page imports
 * it only through `./controls`.
 */

const attachedHeaders = new WeakMap<HTMLElement, Kept<() => void>>();

/** The header that writes each root's height, the newest attached. */
const owners = new WeakMap<HTMLElement, HTMLElement>();

/**
 * Writes a pinned site header's drawn height to the root each time it changes, as its pages wrap
 * at a larger text size or under a visitor's text spacing, so what the keyboard or a link in the
 * page scrolls into view lands clear of it whatever its shape. Where the header would cover more
 * than a third of the screen it is marked to scroll with the page. A page opened at a link to a
 * part of it, whose part lands under the header before this runs, has that part scrolled clear
 * once. Taking it down, by the function it returns or by its `signal`, leaves design-kit's own
 * estimate.
 */
export const attachSiteHeader = (header: HTMLElement, options?: AttachOptions): (() => void) => {
    // A query that found no header, which a page without types can pass on, is refused.
    if (!(header as HTMLElement | null)) throw new Error('a pinned site header needs its header');
    const idle = () => undefined;
    const already = join(attachedHeaders, header, options, idle);
    if (already) return already;
    if (options?.signal?.aborted) return idle;
    const down = teardown(options?.signal);
    const document = header.ownerDocument;
    const view = viewOf(document);
    const root = document.documentElement;
    // The newest header attached owns the root's height, so an older one, or one taken out of the
    // page, neither writes over it nor takes it away.
    owners.set(root, header);
    const owns = () => owners.get(root) === header;
    let first = true;
    const measure = () => {
        if (!owns() || !header.isConnected) return;
        const height = header.getBoundingClientRect().height;
        // Read against the screen with the browser's bars put away, which stays put as a phone's
        // address bar shows and hides, so the header does not flip as the page scrolls.
        const screen =
            Number.parseFloat(getComputedStyle(root).getPropertyValue('--_dk-screen-height')) ||
            (view?.innerHeight ?? Infinity);
        header.toggleAttribute('data-unpinned', height * 3 > screen);
        // Where the browser's jump to the part a link named left it, by the estimate's room.
        const kept = Number.parseFloat(getComputedStyle(root).scrollPaddingTop);
        root.style.setProperty('--_dk-site-header', `${String(height)}px`);
        if (!first) return;
        first = false;
        // That part, under the header, is scrolled clear once. A part the visitor or a restored
        // scroll moved elsewhere, an address that names no part and one malformed are left alone.
        let part: Element | null;
        try {
            part = document.getElementById(decodeURIComponent(view?.location.hash.slice(1) ?? ''));
        } catch {
            return;
        }
        const top = part?.getBoundingClientRect().top;
        if (
            top !== undefined &&
            Math.abs(top - kept) < 1 &&
            top < header.getBoundingClientRect().bottom
        )
            part?.scrollIntoView();
    };
    const sized = sizeWatch(measure);
    sized?.observe(header);
    view?.addEventListener('resize', measure, { signal: down.signal });
    down.add(() => {
        sized?.disconnect();
        header.removeAttribute('data-unpinned');
        if (!owns()) return;
        owners.delete(root);
        root.style.removeProperty('--_dk-site-header');
    });
    // Measured at once as well as by the observer, so a jump the browser makes to a part the
    // address names after the script runs already keeps the drawn header's room.
    measure();
    return keep(attachedHeaders, header, down, down.stop);
};
