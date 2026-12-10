import { type AttachOptions, join, keep, type Kept, teardown } from './teardown.js';

/*
 * A page's contents, which marks the section in view while the list stays in sight beside the
 * column. No entry of the package names this module, so a page imports it only through
 * `./controls`.
 */

const attachedLists = new WeakMap<HTMLElement, Kept<() => void>>();

/** Whether an element draws a box in the page's flow, as a footer does and a script does not. */
const inFlow = (element: Element): boolean => {
    const { display, position } = getComputedStyle(element);
    return (
        display !== 'none' &&
        display !== 'contents' &&
        position !== 'fixed' &&
        position !== 'absolute'
    );
};

/**
 * Each top-level link of the list by the section it names, in the list's order. A link counts only
 * where its hash decodes and names an element inside a `section` of the page. The id is looked up
 * in the list's own root, so a list inside a shadow root finds its sections there.
 */
const sectionsOf = (list: HTMLElement, page: Element | null): Map<Element, HTMLAnchorElement> => {
    const root = list.getRootNode() as Partial<Pick<Document, 'getElementById'>>;
    const at = new Map<Element, HTMLAnchorElement>();
    for (const link of list.querySelectorAll<HTMLAnchorElement>(
        ':scope > .dk-contents-list > ul > li > a[href^="#"]'
    )) {
        let id: string;
        try {
            id = decodeURIComponent(link.hash.slice(1));
        } catch {
            continue;
        }
        const section = id ? root.getElementById?.(id)?.closest('section') : undefined;
        if (section && page?.contains(section)) at.set(section, link);
    }
    return at;
};

/**
 * The page's end: the first element after it with a box in the flow, passing over a script, a
 * template, anything hidden and a fixed toast region, or where none follows, its own last.
 */
const endOf = (page: Element | null): Element | undefined => {
    let end = page?.nextElementSibling;
    while (end && !inFlow(end)) end = end.nextElementSibling;
    return end ?? [...(page?.children ?? [])].findLast(inFlow);
};

/** Marks the link shown, if any, and takes the mark off each other link of the list's. */
const markOnly = (links: Iterable<HTMLAnchorElement>, shown?: HTMLAnchorElement) => {
    for (const link of links) {
        if (link === shown) link.setAttribute('aria-current', 'location');
        else if (link.getAttribute('aria-current') === 'location')
            link.removeAttribute('aria-current');
    }
};

/** Brings a link into the list's own scroll by whole pixels, so the window never moves. */
const bringIn = (scroller: HTMLElement, shown: HTMLAnchorElement) => {
    const link = shown.getBoundingClientRect();
    const box = scroller.getBoundingClientRect();
    if (link.top < box.top) scroller.scrollTop -= Math.ceil(box.top - link.top);
    else if (link.bottom > box.bottom) scroller.scrollTop += Math.ceil(link.bottom - box.bottom);
};

/**
 * Marks the link to the section in view with `aria-current="location"`, while the list sticks
 * beside the column, which the sheet decides from 64rem, so on a phone nothing is marked. The
 * section in view is the one that crosses a line a third of the way down what the window shows
 * under the root's scroll padding, so under a pinned header the line is in what the visitor sees.
 * The mark stays between two sections, clears above the first, and moves to the last link once
 * what follows the page is wholly in sight, so a last section shorter than the line still takes
 * it. Only the list's own links to a `section` inside the page count, so a link to anywhere else
 * is never marked. The marked link is brought into the list's own scroll, never by moving the
 * window. It takes the contents' nav or anything in it, attaches each list once, and returns what
 * takes it down again, as its `signal` does.
 */
export const attachContents = (element: HTMLElement, options?: AttachOptions): (() => void) => {
    const list = element.closest<HTMLElement>('.dk-contents');
    if (!list) throw new Error('a contents list needs its nav');
    if (options?.signal?.aborted) return () => undefined;
    const already = join(attachedLists, list, options);
    if (already) return already;
    const down = teardown(options?.signal);
    const page = list.parentElement;
    const scroller = list.querySelector<HTMLElement>(':scope > .dk-contents-list');
    const at = sectionsOf(list, page);
    const last = [...at.values()].at(-1);
    let here: HTMLAnchorElement | undefined;
    let atEnd = false;
    const mark = () => {
        if (down.signal.aborted) return;
        // Read at each mark, so the one breakpoint lives in the sheet.
        const sticks = scroller && getComputedStyle(scroller).position === 'sticky';
        const shown = sticks ? (atEnd ? last : here) : undefined;
        markOnly(at.values(), shown);
        if (scroller && shown) bringIn(scroller, shown);
    };
    let line = 0;
    // The last section whose top has passed the line, read whenever a section crosses it, so a
    // jump that passes over sections, or back above the first, marks where it lands.
    const seen = () => {
        here = undefined;
        for (const [section, link] of at)
            if (section.getBoundingClientRect().top < line + 1) here = link;
        mark();
    };
    let spy: IntersectionObserver | undefined;
    // A band one pixel tall at the line, in pixels, so it is built again as the window resizes.
    const watch = () => {
        spy?.disconnect();
        const height = innerHeight;
        const pinned =
            Number.parseFloat(
                getComputedStyle(list.ownerDocument.documentElement).scrollPaddingBlockStart
            ) || 0;
        line = Math.round(pinned + (height - pinned) / 3);
        spy = new IntersectionObserver(seen, {
            rootMargin: `-${String(line)}px 0px -${String(height - line - 1)}px`,
        });
        for (const section of at.keys()) spy.observe(section);
    };
    watch();
    addEventListener('resize', watch, { signal: down.signal });
    const end = endOf(page);
    const foot = new IntersectionObserver(
        ([entry]) => {
            atEnd = entry?.isIntersecting === true;
            mark();
        },
        { rootMargin: '0px 0px 1px', threshold: 1 }
    );
    if (end) foot.observe(end);
    // Marked again as the layout turns, as the list starts or stops sticking.
    const sized = new ResizeObserver(mark);
    sized.observe(list);
    down.add(() => {
        spy?.disconnect();
        foot.disconnect();
        sized.disconnect();
        markOnly(at.values());
    });
    return keep(attachedLists, list, down, down.stop);
};
