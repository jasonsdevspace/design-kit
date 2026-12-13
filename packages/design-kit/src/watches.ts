/*
 * How the controls watch what layout changes: an element's size and elements crossing a band of
 * the window, each only where the window has the observer, as jsdom in a page's unit tests has
 * neither. No entry of the package exports this module, so a page never reaches it.
 */

/**
 * A watch on an element's size, or none where the window has no `ResizeObserver`, as jsdom in a
 * page's unit tests, which lays nothing out whose size could change.
 */
export const sizeWatch = (heard: () => void): ResizeObserver | undefined =>
    // eslint-disable-next-line no-restricted-globals -- the one watch on a size
    typeof ResizeObserver === 'function' ? new ResizeObserver(heard) : undefined;

/**
 * A watch on elements crossing a band of the window, or none where the window has no
 * `IntersectionObserver`, as jsdom in a page's unit tests, which lays nothing out that could cross.
 */
export const sightWatch = (
    heard: IntersectionObserverCallback,
    band: IntersectionObserverInit
): IntersectionObserver | undefined =>
    // eslint-disable-next-line no-restricted-globals -- the one watch on a crossing
    typeof IntersectionObserver === 'function' ? new IntersectionObserver(heard, band) : undefined;
