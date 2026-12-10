import { type AttachOptions, join, keep, type Kept, teardown } from './teardown.js';

/*
 * A pinned site header's height, written on the root, where the tokens read it for what scrolls
 * into view and for --dk-sticky-top. No entry of the package names this module, so a page imports
 * it only through `./controls`.
 */

const attachedHeaders = new WeakMap<HTMLElement, Kept<() => void>>();

/**
 * Writes a pinned site header's drawn height to the root each time it changes, as its pages wrap
 * at a larger text size or under a visitor's text spacing, so what the keyboard or a link in the
 * page scrolls into view lands clear of it whatever its shape. Where the header would cover more
 * than a third of the screen it is marked to scroll with the page. A page opened at a link to a
 * part of it, whose part lands under the header before this runs, has that part scrolled clear
 * once. Taking it down, by the function it returns or by its `signal`, leaves the kit's own
 * estimate.
 */
export const attachSiteHeader = (header: HTMLElement, options?: AttachOptions): (() => void) => {
    const idle = () => undefined;
    const already = join(attachedHeaders, header, options, idle);
    if (already) return already;
    if (options?.signal?.aborted) return idle;
    const down = teardown(options?.signal);
    const document = header.ownerDocument;
    const view = document.defaultView;
    const root = document.documentElement;
    let first = true;
    const measure = () => {
        const height = header.getBoundingClientRect().height;
        header.toggleAttribute('data-unpinned', height * 3 > (view?.innerHeight ?? Infinity));
        root.style.setProperty('--_dk-site-header', `${height}px`);
        if (!first) return;
        first = false;
        // The part a link named, drawn under the header by the estimate, is scrolled clear once.
        // An address that names no part, or one malformed, is left alone.
        let part: Element | null;
        try {
            part = document.getElementById(decodeURIComponent(view?.location.hash.slice(1) ?? ''));
        } catch {
            return;
        }
        const top = part?.getBoundingClientRect().top;
        if (top !== undefined && top >= 0 && top < header.getBoundingClientRect().bottom)
            part?.scrollIntoView();
    };
    const sized = new ResizeObserver(measure);
    sized.observe(header);
    view?.addEventListener('resize', measure, { signal: down.signal });
    down.add(() => {
        sized.disconnect();
        header.removeAttribute('data-unpinned');
        root.style.removeProperty('--_dk-site-header');
    });
    // Measured at once as well as by the observer, so a jump the browser makes to a part the
    // address names after the script runs already keeps the drawn header's room.
    measure();
    return keep(attachedHeaders, header, down, down.stop);
};
