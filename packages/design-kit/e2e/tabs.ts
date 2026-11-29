import type { Page } from '@playwright/test';

/*
 * The recorder of a walk through a page by Tab, which the site's spec takes from here, since it
 * reads the page alone and imports nothing of the kit. Every press is the browser's own Tab, and
 * the page keeps the record, so a test asks the page once at the end rather than after every stop.
 */

/** What the page reports of a walk by Tab. */
export type TabRecord = {
    /** The Tabs the page heard, in its own document and in frames of its origin. */
    readonly tabs: number;
    /** Whether focus came back to the first element the walk reached, or left the document. */
    readonly wrapped: boolean;
    /** Each Tab before the walk wrapped that left focus where it was, as a trap on Tab does. */
    readonly stalls: readonly number[];
    /** The elements the walk reached before it wrapped, each counted once. */
    readonly reached: number;
    /** The elements outside inert containers that Tab stops on, as the page counted them. */
    readonly tabbable: number;
    /** Each of those the walk never reached. */
    readonly missed: readonly string[];
    /** Each element the walk reached that the page did not count as one Tab stops on. */
    readonly extra: readonly string[];
    /** Each element focus landed on inside an inert container, with when it landed there. */
    readonly inside: readonly string[];
};

/** The recorder the page keeps on its window. */
type TabRecorder = {
    /** Counts a Tab pressed in this document or in a frame of the same origin inside it. */
    readonly tab: (before: Element | null) => void;
    /** The elements Tab stops on outside inert containers, counted as the walk begins. */
    readonly count: () => number;
    /** The record of the walk so far. */
    readonly read: () => TabRecord;
};

declare global {
    interface Window {
        tabRecorder?: TabRecorder;
    }
}

/**
 * Keeps the record of a walk by Tab on the window as `tabRecorder`. It runs in the browser, by
 * `addInitScript` before the page loads, so focus landing in an inert container while the page's
 * own scripts run is named too.
 *
 * It reads the element focus lands on from the event's path, so an element inside a shadow root is
 * read as itself, and an element counts as inside an inert container where an ancestor in its own
 * tree or around any shadow host it sits in is inert. A closed shadow root cannot be read from the
 * page, so only open ones are covered. A frame counts as one stop and what it holds is not walked:
 * a frame of the page's origin passes its Tabs to the page, so the count of presses holds, but
 * where focus lands inside a frame, and any trap there, goes unread.
 *
 * The walk begins where focus is, on an element the page focused as it loaded or at the start of
 * the document. It wraps when focus comes back to the first stop it reached, where it began on
 * focus the page set when it has reached every stop, and where it began at the start of the
 * document when focus leaves the document for the browser's own controls. Before then each Tab must
 * move focus, and the elements reached are held to the ones the page counts as stops: every element
 * with a tab index of zero or more that is enabled, drawn and visible, a link or an area only with
 * an address, an area drawn by the picture its map belongs to, a scrolling box with nothing
 * focusable inside, a radio counted once for its group, where only the checked one or else the
 * first is a stop, and none inside an inert container or outside the topmost open modal.
 */
export const recordTabs = (): void => {
    if (window !== window.top) {
        // A frame of the page's origin passes each Tab to the page, and one of another origin,
        // which the page cannot be reached from, keeps none.
        window.addEventListener(
            'keydown',
            (event) => {
                if (event.key !== 'Tab') return;
                try {
                    window.top?.tabRecorder?.tab(document.activeElement);
                } catch {
                    // The page is of another origin.
                }
            },
            true
        );
        return;
    }
    let tabs = 0;
    let first: Element | undefined;
    let seeded = false;
    let wrapped = false;
    let landed = false;
    let before: Element | null = null;
    let tabbable: Element[] = [];
    const reached = new Set<Element>();
    const stalls: number[] = [];
    const inside: string[] = [];

    /** The element itself and each shadow host around it, innermost first. */
    const outward = (element: Element): Element[] => {
        const chain: Element[] = [];
        for (let at: Element | null = element; at !== null;) {
            chain.push(at);
            const root = at.getRootNode();
            at = root instanceof ShadowRoot ? root.host : null;
        }
        return chain;
    };
    const inert = (element: Element): boolean =>
        outward(element).some((at) => at.closest('[inert]') !== null);
    const textOf = (element: Element, ids: string): string => {
        const root = element.getRootNode();
        if (!(root instanceof Document || root instanceof ShadowRoot)) return '';
        return ids
            .split(/\s+/)
            .map((id) => (id === '' ? '' : (root.getElementById(id)?.textContent ?? '')))
            .join(' ');
    };
    const nameOf = (element: Element): string => {
        const labels =
            'labels' in element && element.labels instanceof NodeList
                ? [...element.labels].map((label) => label.textContent).join(' ')
                : '';
        // The first of these with any words, so a label of spaces falls through to the next.
        const name =
            [
                element.getAttribute('aria-label'),
                textOf(element, element.getAttribute('aria-labelledby') ?? ''),
                labels,
                element.textContent,
                element.getAttribute('title'),
            ]
                .map((words) => (words ?? '').trim().replace(/\s+/g, ' '))
                .find((words) => words !== '') ?? '';
        const id = element.id === '' ? '' : `#${element.id}`;
        // A field with no words is named by its type and its name instead.
        const field = ['type', 'name']
            .filter((attribute) => name === '' && element.hasAttribute(attribute))
            .map((attribute) => ` ${attribute}="${element.getAttribute(attribute) ?? ''}"`)
            .join('');
        const words = name === '' && field !== '' ? '' : ` "${name.slice(0, 40)}"`;
        return `${element.localName}${id}${field}${words}`;
    };
    const everyElement = (root: Document | ShadowRoot): Element[] =>
        [...root.querySelectorAll('*')].flatMap((element) => [
            element,
            ...(element.shadowRoot ? everyElement(element.shadowRoot) : []),
        ]);
    // An area is drawn by the picture that uses its map, and has no box of its own.
    const drawn = (element: Element): boolean => {
        if (!(element instanceof HTMLAreaElement))
            return element.checkVisibility({ visibilityProperty: true });
        const map = element.closest('map');
        const picture = map && document.querySelector(`img[usemap="#${CSS.escape(map.name)}"]`);
        return picture?.checkVisibility({ visibilityProperty: true }) ?? false;
    };
    // A link or an area with no address reports a tab index of zero but takes no focus without one.
    // A link in a drawing may give its address in the XLink namespace, which no selector matches.
    const addressed = (element: Element): boolean =>
        !element.matches(':is(a, area)') ||
        element.hasAttribute('href') ||
        element.hasAttribute('tabindex') ||
        (element instanceof SVGAElement &&
            element.hasAttributeNS('http://www.w3.org/1999/xlink', 'href'));
    const focusable = (element: Element): boolean =>
        (element instanceof HTMLElement || element instanceof SVGElement) &&
        element.tabIndex >= 0 &&
        addressed(element);
    // A box that scrolls with nothing focusable inside takes focus itself, so its words can be
    // scrolled by the keyboard, unless a tab index set on it says otherwise.
    const scroller = (element: Element): boolean => {
        if (element.hasAttribute('tabindex') || element === document.documentElement) return false;
        if (element === document.body) return false;
        const style = getComputedStyle(element);
        const scrolls = [style.overflowX, style.overflowY].some((overflow) =>
            ['auto', 'scroll'].includes(overflow)
        );
        const overflows =
            element.scrollHeight > element.clientHeight ||
            element.scrollWidth > element.clientWidth;
        return (
            scrolls &&
            overflows &&
            ![...element.querySelectorAll('*')].some(
                (inner) => focusable(inner) || inner.hasAttribute('tabindex')
            )
        );
    };
    const isStop = (element: Element, modal: Element | undefined): boolean =>
        (focusable(element) || scroller(element)) &&
        !element.matches(':disabled') &&
        drawn(element) &&
        !inert(element) &&
        (modal === undefined || outward(element).some((at) => modal.contains(at)));
    // Only the topmost open modal is free, and it is drawn over the rest, so the point in its
    // middle finds it, where the middle of one beneath finds the backdrop of the one over it.
    const topmost = (modals: readonly Element[]): Element | undefined =>
        modals.find((modal) => {
            const box = modal.getBoundingClientRect();
            const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
            return hit !== null && outward(hit).some((at) => modal.contains(at));
        }) ?? modals.at(-1);
    // Tab stops once in a group of radios, on the checked one or, where none is checked, the first.
    const oncePerGroup = (stops: Element[]): Element[] => {
        const groups = new Map<Node, Map<string, HTMLInputElement[]>>();
        for (const stop of stops)
            if (stop instanceof HTMLInputElement && stop.type === 'radio' && stop.name !== '') {
                const owner = stop.form ?? stop.getRootNode();
                const names = groups.get(owner) ?? new Map<string, HTMLInputElement[]>();
                groups.set(owner, names);
                names.set(stop.name, [...(names.get(stop.name) ?? []), stop]);
            }
        const skipped = new Set<Element>();
        for (const names of groups.values())
            for (const radios of names.values()) {
                const kept = radios.find((radio) => radio.checked) ?? radios[0];
                for (const radio of radios) if (radio !== kept) skipped.add(radio);
            }
        return stops.filter((stop) => !skipped.has(stop));
    };
    /** The element focus is on, inside any open shadow roots. */
    const focused = (): Element | null => {
        let at = document.activeElement;
        while (at?.shadowRoot?.activeElement) at = at.shadowRoot.activeElement;
        return at;
    };
    const finish = () => {
        if (tabs === 0 || wrapped || landed) return;
        const now = document.activeElement;
        const left =
            (!document.hasFocus() && !(now instanceof HTMLIFrameElement)) ||
            ((now === null || now === document.body) &&
                before !== null &&
                before !== document.body);
        // Leaving the document ends the walk only where it began at the document's start.
        if (left && !seeded) wrapped = true;
        else if (left || (now instanceof HTMLIFrameElement && now !== before)) {
            if (now instanceof HTMLIFrameElement) reached.add(now);
        } else stalls.push(tabs);
    };
    const tab = (from: Element | null) => {
        finish();
        tabs += 1;
        landed = false;
        before = from;
    };
    window.addEventListener(
        'keydown',
        (event) => {
            if (event.key === 'Tab') tab(document.activeElement);
        },
        true
    );
    window.addEventListener(
        'focusin',
        (event) => {
            const [target] = event.composedPath();
            if (!(target instanceof Element)) return;
            if (tabs > 0 && !wrapped) {
                landed = true;
                if (first === undefined) first = target;
                else if (target === first) wrapped = true;
                if (!wrapped) reached.add(target);
                // A walk that began on focus the page set ends once it has reached every stop,
                // since where it began may be no stop it comes back to.
                if (seeded && tabbable.every((stop) => reached.has(stop))) wrapped = true;
            }
            if (inert(target))
                inside.push(
                    `${tabs === 0 ? 'before the first Tab' : `tab stop ${String(tabs)}`}: ${nameOf(target)}`
                );
        },
        true
    );
    window.tabRecorder = {
        tab,
        count: () => {
            const elements = everyElement(document);
            const modal = topmost(elements.filter((element) => element.matches(':modal')));
            tabbable = oncePerGroup(elements.filter((element) => isStop(element, modal)));
            // A walk begins where the page put focus, and counts that element as its first where it
            // is a stop.
            const start = focused();
            if (start !== null && start !== document.body) {
                seeded = true;
                if (tabbable.includes(start)) {
                    first = start;
                    reached.add(start);
                }
            }
            return tabbable.length;
        },
        read: () => {
            finish();
            landed = true;
            return {
                tabs,
                wrapped,
                stalls: [...stalls],
                reached: reached.size,
                tabbable: tabbable.length,
                missed: tabbable.filter((stop) => !reached.has(stop)).map(nameOf),
                extra: [...reached].filter((stop) => !tabbable.includes(stop)).map(nameOf),
                inside: [...inside],
            };
        },
    };
};

/**
 * Walks a page `recordTabs` was added to before it loaded: counts the stops the page holds, presses
 * Tab once for each and once more, or the number of times given, and reads the record once.
 */
export const walkByTab = async (page: Page, presses?: number): Promise<TabRecord> => {
    const count = await page.evaluate(() => {
        if (window.tabRecorder === undefined)
            throw new Error('expected the page to keep a record of its Tabs');
        return window.tabRecorder.count();
    });
    for (let press = 0; press < (presses ?? count + 1); press += 1)
        await page.keyboard.press('Tab');
    return page.evaluate(() => {
        if (window.tabRecorder === undefined)
            throw new Error('expected the page to keep a record of its Tabs');
        return window.tabRecorder.read();
    });
};
