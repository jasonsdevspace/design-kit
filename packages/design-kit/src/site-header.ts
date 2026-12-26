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
 * Keeps what the keyboard or a link scrolls into view clear of a pinned site header, by writing the
 * header's drawn height on the root as it changes. Pass the page's one header with
 * `dk-site-header-pinned` once it is drawn. A header that would cover more than a third of the
 * screen is let scroll with the page. It returns a function that takes it down.
 *
 * @see https://github.com/jasonsdevspace/design-kit/blob/main/packages/design-kit/REFERENCE.md#a-pinned-site-header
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
