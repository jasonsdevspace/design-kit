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
 * page, so only open ones are covered. A frame of the page's origin passes its Tabs to the page,
 * and a frame the walk enters counts as one stop, since what it holds is its own document.
 *
 * The walk wraps when focus comes back to the first element it reached or leaves the document for
 * the browser's own controls. Before then each Tab must move focus, and the elements reached are
 * held to the ones the page counts as stops: every element with a tab index of zero or more that
 * is enabled, drawn and visible and outside any inert container, a radio counted once for its
 * group, where only the checked one or else the first is a stop.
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
    let wrapped = false;
    let landed = false;
    let before: Element | null = null;
    let tabbable: Element[] = [];
    const reached = new Set<Element>();
    const stalls: number[] = [];
    const inside: string[] = [];

    const inert = (element: Element): boolean => {
        for (let at: Element | null = element; at !== null;) {
            if (at.closest('[inert]') !== null) return true;
            const root = at.getRootNode();
            at = root instanceof ShadowRoot ? root.host : null;
        }
        return false;
    };
    const nameOf = (element: Element): string => {
        const root = element.getRootNode() as Document | ShadowRoot;
        const labeledBy = (element.getAttribute('aria-labelledby') ?? '')
            .split(/\s+/)
            .map((id) => (id === '' ? '' : (root.getElementById(id)?.textContent ?? '')))
            .join(' ');
        // The first of these with any words, so a label of spaces falls through to the next.
        const name =
            [
                element.getAttribute('aria-label'),
                labeledBy,
                element.textContent,
                element.getAttribute('title'),
            ]
                .map((words) => (words ?? '').trim())
                .find((words) => words !== '') ?? '';
        const id = element.id === '' ? '' : `#${element.id}`;
        return `${element.localName}${id} "${name.replace(/\s+/g, ' ').slice(0, 40)}"`;
    };
    const everyElement = (root: Document | ShadowRoot): Element[] =>
        [...root.querySelectorAll('*')].flatMap((element) => [
            element,
            ...(element.shadowRoot ? everyElement(element.shadowRoot) : []),
        ]);
    // A link with no address reports a tab index of zero but takes no focus without one set.
    const isStop = (element: Element): boolean =>
        (element instanceof HTMLElement || element instanceof SVGElement) &&
        element.tabIndex >= 0 &&
        !element.matches(':is(a, area):not([href], [tabindex])') &&
        !element.matches(':disabled') &&
        element.checkVisibility({ visibilityProperty: true }) &&
        !inert(element);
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
    const finish = () => {
        if (tabs === 0 || wrapped || landed) return;
        const now = document.activeElement;
        const left =
            (!document.hasFocus() && !(now instanceof HTMLIFrameElement)) ||
            ((now === null || now === document.body) &&
                before !== null &&
                before !== document.body);
        if (left) wrapped = true;
        else if (now instanceof HTMLIFrameElement && now !== before) reached.add(now);
        else stalls.push(tabs);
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
            tabbable = oncePerGroup(everyElement(document).filter(isStop));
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
