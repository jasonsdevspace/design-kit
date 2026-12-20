import { nextElementOf, outFrom, parentElementOf, viewOf } from './find.js';
import { type AttachOptions, join, keep, type Kept, teardown } from './teardown.js';
import { sightWatch, sizeWatch } from './watches.js';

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

/** What a link's hash names in the list's own root, or nothing where the hash does not decode. */
const namedBy = (list: HTMLElement, link: HTMLAnchorElement): Element | null | undefined => {
    try {
        const id = decodeURIComponent(link.hash.slice(1));
        const root = list.getRootNode() as Partial<Pick<Document, 'getElementById'>>;
        return id ? root.getElementById?.(id) : undefined;
    } catch {
        return undefined;
    }
};

/**
 * Each section by the first top-level link of the list that names it, in the page's order, so a
 * list written in another order still marks the section the visitor sees. A link counts only where
 * its hash decodes and names an element inside a `section` of the page. The id is looked up in the
 * list's own root, so a list inside a shadow root finds its sections there.
 */
const sectionsOf = (list: HTMLElement, page: Element | null): [Element, HTMLAnchorElement][] => {
    const at = new Map<Element, HTMLAnchorElement>();
    for (const link of list.querySelectorAll<HTMLAnchorElement>(
        ':scope > .dk-contents-list > ul > li > a[href^="#"]'
    )) {
        const section = namedBy(list, link)?.closest('section');
        if (section && page?.contains(section) && !at.has(section)) at.set(section, link);
    }
    return [...at].sort(([one], [other]) =>
        one.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
    );
};

/**
 * The page's end: the first element after it with a box in the flow, passing over a script, a
 * template, anything hidden and a fixed toast region, and looking past what holds the page where
 * nothing follows it there, as a footer after a `main` that holds the page. Where nothing follows
 * at all, it is the page's own last.
 */
const endOf = (page: Element | null): Element | undefined => {
    for (let from = page; from; from = parentElementOf(from)) {
        let end = nextElementOf(from);
        while (end && !inFlow(end)) end = nextElementOf(end);
        if (end) return end;
    }
    return [...(page?.children ?? [])].findLast(inFlow);
};

/** Brings a link into the list's own scroll by whole pixels, so the window never moves. */
const bringIn = (scroller: HTMLElement, shown: HTMLAnchorElement) => {
    const link = shown.getBoundingClientRect();
    const box = scroller.getBoundingClientRect();
    if (link.top < box.top) scroller.scrollTop -= Math.ceil(box.top - link.top);
    else if (link.bottom > box.bottom) scroller.scrollTop += Math.ceil(link.bottom - box.bottom);
};

/** The root's scroll padding at its start, in pixels, which reads `auto` where none is kept. */
const paddingOf = (document: Document): number =>
    Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingBlockStart) || 0;

/**
 * How long a page stays still, in milliseconds, before the scroll a press caused is taken as over.
 * A smooth scroll moves the page every few frames, so it is not over until it stops.
 */
const STILL = 100;

/**
 * Puts the page where Back or Forward returns to when one lands in the middle of a scroll. Chrome
 * drops that place as the next frame of a smooth scroll takes the page over, so the page is put
 * there in the frame after, at once. Where the visitor left each entry is noted as they leave it,
 * wherever they had scrolled to, but an entry left while the page was still on its way there goes
 * to what its hash names. A page that restores its own scroll is left to it. It calls `put` once
 * the page is there, so the link pressed lets go.
 */
const holdPlaces = (view: Window, put: () => void, signal: AbortSignal) => {
    const { document, history } = view;
    // Typed as always there, but an older browser and jsdom have none.
    const navigation = view.navigation as Navigation | undefined;
    const left = new Map<string | undefined, number>();
    let moving = false;
    let arriving = false;
    // An element's own scroll never bubbles, so only the page's reaches the window.
    for (const type of ['scroll', 'scrollend'])
        view.addEventListener(
            type,
            () => {
                moving = type === 'scroll';
                arriving &&= moving;
            },
            { signal }
        );
    navigation?.addEventListener(
        'currententrychange',
        ({ navigationType, from }) => {
            const top = left.get(navigation.currentEntry?.key);
            if (moving && arriving) left.delete(from.key);
            else left.set(from.key, view.scrollY);
            arriving = true;
            if (moving && navigationType === 'traverse' && history.scrollRestoration === 'auto')
                view.requestAnimationFrame(() => {
                    if (signal.aborted) return;
                    if (top === undefined)
                        document.querySelector(':target')?.scrollIntoView({ behavior: 'instant' });
                    else view.scrollTo({ top, behavior: 'instant' });
                    put();
                });
        },
        { signal }
    );
};

/**
 * Marks the link to the section in view with `aria-current="location"`, while the list sticks
 * beside the column, which the sheet decides from 64rem, so on a phone nothing is marked. The
 * section in view is the last whose top has passed a line a third of the way down what the window
 * shows under the root's scroll padding, so under a pinned header the line is in what the visitor
 * sees, and it follows that padding as a pinned header grows or lets go. The mark stays between two
 * sections, clears above the first, and moves to the last link once what follows the page is wholly
 * in sight, so a last section shorter than the line still takes it. A link pressed is marked at
 * once and stays marked until the visitor next scrolls, since the line marks the section after a
 * short one and the page's end marks the last, and a press in a group marks its section. Only the
 * list's own links to a `section` inside the page count, so a link to anywhere else is never
 * marked, and a mark the page set itself is left alone. The marked link is brought into the list's
 * own scroll, never by moving the window. It takes the contents' nav or anything in it, attaches
 * each list once, and returns what takes it down again, as its `signal` does.
 */
export const attachContents = (element: HTMLElement, options?: AttachOptions): (() => void) => {
    const list = element.closest<HTMLElement>('.dk-contents');
    if (!list) throw new Error('a contents list needs its nav');
    if (options?.signal?.aborted) return () => undefined;
    const already = join(attachedLists, list, options);
    if (already) return already;
    const down = teardown(options?.signal);
    const document = list.ownerDocument;
    const view = viewOf(document);
    const page = parentElementOf(list);
    const scroller = list.querySelector<HTMLElement>(':scope > .dk-contents-list');
    const sections = sectionsOf(list, page);
    const last = sections.at(-1)?.[1];
    const end = endOf(page);
    let here: HTMLAnchorElement | undefined;
    let atEnd = false;
    // The link this function marked, so only its own mark is ever taken off.
    let ours: HTMLAnchorElement | undefined;
    // The section whose link was pressed, until the visitor scrolls, with the link to mark and what
    // the press leads to, and where the section's top came to rest, read once the scroll the press
    // caused is over.
    let pressed:
        | { readonly section: Element; readonly link: HTMLAnchorElement; readonly to: Element }
        | undefined;
    let rest = 0;
    let settling = 0;
    const unmark = () => {
        if (ours?.getAttribute('aria-current') === 'location') ours.removeAttribute('aria-current');
        ours = undefined;
    };
    const mark = () => {
        if (down.signal.aborted) return;
        // Read at each mark, so the one breakpoint lives in the sheet.
        const sticks = scroller && getComputedStyle(scroller).position === 'sticky';
        const shown = sticks ? (pressed?.link ?? (atEnd ? last : here)) : undefined;
        if (shown !== ours) {
            unmark();
            if (shown && !shown.hasAttribute('aria-current')) {
                shown.setAttribute('aria-current', 'location');
                ours = shown;
            }
        }
        if (scroller && shown) bringIn(scroller, shown);
    };
    let pinned = paddingOf(document);
    let line = 0;
    // The last section whose top has passed the line, read whenever a section crosses it, so a
    // jump that passes over sections, or back above the first, marks where it lands.
    const seen = () => {
        here = undefined;
        for (const [section, link] of sections)
            if (section.getBoundingClientRect().top < line + 1) here = link;
        mark();
    };
    let spy: ReturnType<typeof sightWatch>;
    // A band one pixel tall at the line, in pixels, so it is built again as the window resizes or
    // the root's scroll padding changes.
    const watch = () => {
        spy?.disconnect();
        const height = view?.innerHeight ?? 0;
        line = Math.round(pinned + (height - pinned) / 3);
        spy = sightWatch(seen, {
            rootMargin: `-${String(line)}px 0px -${String(height - line - 1)}px`,
        });
        for (const [section] of sections) spy?.observe(section);
    };
    // A pinned header writes its height on the root and marks itself to scroll, after this
    // attaches or as it grows, so the line moves when the root's scroll padding does.
    const follow = (always = false) => {
        const now = paddingOf(document);
        if (!always && now === pinned) return;
        pinned = now;
        watch();
    };
    watch();
    view?.addEventListener('resize', () => follow(true), { signal: down.signal });
    const changed = new MutationObserver(() => follow());
    changed.observe(document.documentElement, { attributeFilter: ['style'] });
    changed.observe(document.body, { attributeFilter: ['data-unpinned'], subtree: true });
    const foot = sightWatch(
        ([entry]) => {
            atEnd = entry?.isIntersecting === true;
            mark();
        },
        { rootMargin: '0px 0px 1px', threshold: 1 }
    );
    if (end) foot?.observe(end);
    const top = () => pressed?.section.getBoundingClientRect().top ?? 0;
    const settled = () => {
        window.clearTimeout(settling);
        settling = 0;
        rest = top();
    };
    const release = () => {
        pressed = undefined;
        mark();
    };
    const settle = (then = settled) => {
        window.clearTimeout(settling);
        settling = window.setTimeout(then, STILL);
    };
    // Still with what the press leads to out of sight, so a drag of the scrollbar, Back or another
    // link took the page over on the way.
    const arrived = () => {
        settled();
        const at = pressed?.to.getBoundingClientRect().top ?? 0;
        if (at < -2 || at > (view?.innerHeight ?? 0)) release();
    };
    list.addEventListener(
        'click',
        ({ target: on, metaKey, ctrlKey, shiftKey, altKey }) => {
            // A press that opens the link somewhere else leaves this page where it is.
            if (metaKey || ctrlKey || shiftKey || altKey) return;
            const own = (on as Element).closest<HTMLAnchorElement>('a[href^="#"]');
            const target = own && namedBy(list, own);
            const named = target?.closest('section');
            // A link in a group may name something outside its section, which is marked even so.
            const at =
                sections.find(([section]) => section === named) ??
                sections.find(([, link]) => parentElementOf(link)?.contains(own));
            if (!at) return;
            pressed = { section: at[0], link: at[1], to: target ?? at[0] };
            settle();
            mark();
        },
        { signal: down.signal }
    );
    // A scroll counts only where it can move the section, so the list's own and a ticker's do not,
    // and a browser that holds the section in place as something above it loads leaves the mark. A
    // scroll inside a shadow root never leaves it, so the list's own root is heard too.
    for (const root of new Set([document, list.getRootNode()]))
        root.addEventListener(
            'scroll',
            ({ target }) => {
                const scroller = target === document ? document.scrollingElement : target;
                let at: Element | null | undefined = pressed?.section;
                while (at && at !== scroller) at = outFrom(at);
                if (!pressed || !at) return;
                if (settling) settle(arrived);
                else if (Math.abs(top() - rest) > 1) release();
            },
            { capture: true, signal: down.signal }
        );
    // A visitor who scrolls before the press's own scroll is over has taken the page from it.
    for (const type of ['wheel', 'touchmove', 'keydown'])
        document.addEventListener(
            type,
            (event) => {
                const { key = ' ' } = event as Partial<KeyboardEvent>;
                if (settling && /^( |ArrowUp|ArrowDown|Page.+|Home|End)$/.test(key)) settled();
            },
            { capture: true, passive: true, signal: down.signal }
        );
    if (view) holdPlaces(view, release, down.signal);
    // Marked again as the layout turns, as the list starts or stops sticking.
    const sized = sizeWatch(mark);
    sized?.observe(list);
    down.add(() => {
        spy?.disconnect();
        foot?.disconnect();
        sized?.disconnect();
        changed.disconnect();
        window.clearTimeout(settling);
        unmark();
    });
    return keep(attachedLists, list, down, down.stop);
};
