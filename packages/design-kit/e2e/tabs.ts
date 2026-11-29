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
    /**
     * Whether, once the walk had reached every stop, focus came back to the first stop it reached
     * or left the document.
     */
    readonly wrapped: boolean;
    /** Each Tab that left focus where it was, as a trap on Tab does. */
    readonly stalls: readonly number[];
    /** The elements the walk reached, each counted once. */
    readonly reached: number;
    /** The elements outside inert containers that Tab stops on, as the page counted them. */
    readonly tabbable: number;
    /** Each of those the walk never reached. */
    readonly missed: readonly string[];
    /** Each element the walk reached that the page did not count as one Tab stops on. */
    readonly extra: readonly string[];
    /** Each element focus landed on inside an inert container, with when it landed there. */
    readonly inside: readonly string[];
    /**
     * Each frame the page holds whose inside it cannot read: one of another origin, an embed, or
     * one that keeps no record, as a frame kept from running scripts does. Nothing inside one of
     * these is walked, and a frame or an object among them that Tab stops on counts as one stop.
     */
    readonly unread: readonly string[];
};

/** What a walk by Tab found, with the number of times Tab was pressed. */
export type TabWalk = TabRecord & { readonly pressed: number };

/** The recorder the page keeps on its window. */
type TabRecorder = {
    /** Counts a Tab pressed in this document or in a frame of its origin inside it. */
    readonly tab: () => void;
    /**
     * Records focus landing on an element, in this document or in a frame of its origin inside
     * it, with whether it sits inside an inert container and its name.
     */
    readonly land: (target: Element, inert: boolean, name: string) => void;
    /**
     * Counts the elements Tab stops on outside inert containers as the walk begins, and gives the
     * number of presses that walks through them all and back round: one for each stop and one to
     * leave the document, and one more where the walk begins on focus that is on no stop.
     */
    readonly count: () => number;
    /** The record of the walk so far. */
    readonly read: () => TabRecord;
};

/** What each document the recorder runs in, the page and every frame, tells of its own tree. */
type TabScope = {
    /**
     * The elements Tab stops on outside inert containers and outside the topmost open modal, with
     * the stops inside each frame of its origin in place of the frame, and a frame that holds none
     * counted as one stop.
     */
    readonly stops: () => Element[];
    /**
     * Each frame in this document, and in the frames of its origin inside it, whose inside cannot
     * be read from here.
     */
    readonly unread: () => Element[];
    /** Whether an element of this document sits inside an inert container, around its frame too. */
    readonly inert: (element: Element) => boolean;
    /** The name a record gives an element of this document. */
    readonly name: (element: Element) => string;
};

declare global {
    interface Window {
        tabRecorder?: TabRecorder;
        tabScope?: TabScope;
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
 * page, so only open ones are covered. A frame of the page's origin is walked as part of the page,
 * as Chromium walks it: its stops take its place in the order, and one that holds no stop is
 * itself a stop, since Chromium then focuses the frame where the HTML standard would pass over it.
 * The recorder runs in the frame too, and passes each Tab and each focus it sees, with the inert
 * check and the stop's name, to the page's record. A frame inside an inert container makes what
 * it holds inert. The page cannot read inside a frame of another origin, an embed, which gives the
 * page no way into its document, or a frame kept from running scripts, where the recorder is added
 * but none of its listeners run. Each is named in the record as unread and nothing inside it is
 * walked, and a frame or an object among them that Tab stops on counts as one stop.
 *
 * The walk begins where focus is, on an element the page focused as it loaded or at the start of
 * the document. Every Tab must move focus, to an element or out of the document, and the walk
 * wraps once it has reached every stop and focus then comes back to the first stop it reached or
 * leaves the document for the browser's own controls. The elements reached are held to the ones
 * the page counts as stops: every element with a tab index of zero or more that is enabled, drawn
 * and visible, a link or an area only with an address, an area drawn by the picture that uses its
 * map, a scrolling box with no stop inside, a radio counted once for its group, where only the
 * checked one or else the first is a stop, and none inside an inert container or outside the
 * topmost open modal dialog, which the recorder follows as the page opens and closes each one,
 * each document its own.
 */
export const recordTabs = (): void => {
    /** Reads what another document holds, missing where it is of another origin or keeps none. */
    const reach = <T>(read: () => T | undefined): T | undefined => {
        try {
            return read();
        } catch {
            return undefined;
        }
    };
    const page = (): TabRecorder | undefined => reach(() => window.top?.tabRecorder);
    /** A frame, an inline frame or an object, which each give a way into the document they hold. */
    const holder = (
        element: Element
    ): element is Element & {
        readonly contentWindow: WindowProxy | null;
        readonly contentDocument: Document | null;
    } => 'contentWindow' in element;
    /** An element that can hold a document, an embed among them, which gives no way into it. */
    const frameOf = (element: Element): boolean => holder(element) || element.localName === 'embed';
    /** The scope of the document a frame holds, where the page can read it. */
    const scopeIn = (frame: Element): TabScope | undefined =>
        holder(frame) ? reach(() => frame.contentWindow?.tabScope) : undefined;
    // The open modal dialogs, in the order the page opened them, so the last is the topmost. Only
    // a modal dialog makes the rest of the page inert, which a full screen element does not.
    const modals: HTMLDialogElement[] = [];
    // A dialog says when it opens and closes, and one that opens as a modal matches `:modal` then.
    // The news stops at the shadow root a dialog sits in, so each open root found is heard too.
    const heard = new WeakSet<ShadowRoot>();
    const toggled = (event: Event) => {
        const dialog = event.target;
        if (!(dialog instanceof HTMLDialogElement) || !(event instanceof ToggleEvent)) return;
        const at = modals.indexOf(dialog);
        if (at >= 0) modals.splice(at, 1);
        if (event.newState === 'open' && dialog.matches(':modal')) modals.push(dialog);
    };
    window.addEventListener('toggle', toggled, true);
    const hear = (root: ShadowRoot) => {
        if (heard.has(root)) return;
        heard.add(root);
        root.addEventListener('toggle', toggled, true);
        root.addEventListener('focusin', focusedIn, true);
    };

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
    // A frame inside an inert container makes the document it holds inert, which the document
    // around the frame tells.
    const inert = (element: Element): boolean =>
        outward(element).some((at) => at.closest('[inert]') !== null) ||
        (reach(() => {
            const frame = window.frameElement;
            return frame === null ? undefined : window.parent.tabScope?.inert(frame);
        }) ??
            false);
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
                textOf(element, element.getAttribute('aria-labelledby') ?? ''),
                element.getAttribute('aria-label'),
                labels,
                element.textContent,
                element.getAttribute('title'),
                element.getAttribute('alt'),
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
    const everyElement = (root: Document | ShadowRoot): Element[] => {
        if (root instanceof ShadowRoot) hear(root);
        return [...root.querySelectorAll('*')].flatMap((element) => [
            element,
            ...(element.shadowRoot ? everyElement(element.shadowRoot) : []),
        ]);
    };
    // An area is drawn by the picture that uses its map, by the map's name or id written exactly,
    // and has no box of its own. Chromium draws no map inside a shadow root, and matches the
    // name with regard to case, as the HTML standard now says.
    const drawn = (element: Element): boolean => {
        if (!(element instanceof HTMLAreaElement))
            return element.checkVisibility({ visibilityProperty: true });
        const map = element.closest('map');
        if (map === null || !(element.getRootNode() instanceof Document)) return false;
        const names = [map.name, map.id].filter((name) => name !== '').map((name) => `#${name}`);
        return [...document.querySelectorAll('img[usemap]')].some(
            (picture) =>
                picture instanceof HTMLImageElement &&
                names.includes(picture.useMap) &&
                picture.checkVisibility({ visibilityProperty: true })
        );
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
        const within = [
            ...(element.shadowRoot ? everyElement(element.shadowRoot) : []),
            ...[...element.querySelectorAll('*')].flatMap((inner) => [
                inner,
                ...(inner.shadowRoot ? everyElement(inner.shadowRoot) : []),
            ]),
        ];
        return scrolls && overflows && !within.some(free);
    };
    // An element focus can reach: enabled, drawn and outside any inert container.
    const free = (element: Element): boolean =>
        focusable(element) && !element.matches(':disabled') && drawn(element) && !inert(element);
    const isStop = (element: Element, modal: Element | undefined): boolean =>
        (focusable(element) || scroller(element)) &&
        !element.matches(':disabled') &&
        drawn(element) &&
        !inert(element) &&
        (modal === undefined || outward(element).some((at) => modal.contains(at)));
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
    const stops = (): Element[] => {
        const elements = everyElement(document);
        // The open modal dialogs in every tree, in the order the page opened them where it was
        // heard, so the last is the topmost, and any opened before its root was heard first.
        const open = elements.filter(
            (element): element is HTMLDialogElement =>
                element instanceof HTMLDialogElement && element.matches(':modal')
        );
        const modal = [
            ...open.filter((dialog) => !modals.includes(dialog)),
            ...modals.filter((dialog) => open.includes(dialog)),
        ].at(-1);
        // Chromium looks inside a frame for its first stop and focuses the frame itself only
        // where it finds none.
        return oncePerGroup(elements.filter((element) => isStop(element, modal))).flatMap(
            (stop) => {
                const within = scopeIn(stop)?.stops() ?? [];
                return within.length > 0 ? within : [stop];
            }
        );
    };
    const unread = (): Element[] =>
        everyElement(document)
            .filter(frameOf)
            .flatMap((frame) => scopeIn(frame)?.unread() ?? [frame]);
    const scope: TabScope = { stops, unread, inert, name: nameOf };
    // A document kept from running scripts still takes the recorder but runs none of its
    // listeners, so it keeps no record, and the page around it reads it as unread.
    const ran: Event[] = [];
    const run = (event: Event) => {
        ran.push(event);
    };
    window.addEventListener('tab-recorder', run);
    window.dispatchEvent(new Event('tab-recorder'));
    window.removeEventListener('tab-recorder', run);
    if (ran.length === 0) return;
    window.tabScope = scope;
    // Focus moving within one shadow root goes no further than the root, so each open root found
    // is heard as well as the window, and an event heard at both is read once.
    const read = new WeakSet<Event>();
    // Each focus is read where it lands, and one in a frame is passed to the page's record.
    const focusedIn = (event: Event) => {
        if (read.has(event)) return;
        read.add(event);
        const [target] = event.composedPath();
        if (target instanceof Element) page()?.land(target, inert(target), nameOf(target));
    };
    window.addEventListener('focusin', focusedIn, true);
    // A Tab pressed while focus is inside a frame reaches only the frame's document, which passes
    // it to the page's record.
    window.addEventListener(
        'keydown',
        (event) => {
            if (event.key === 'Tab') page()?.tab();
        },
        true
    );
    if (window !== window.top) return;

    let tabs = 0;
    let first: Element | undefined;
    let wrapped = false;
    let landed = false;
    let before: Element | null = null;
    // Whether a walk has begun. What focus did as the page loaded counts for the first walk only.
    let walked = false;
    let tabbable: Element[] = [];
    const reached = new Set<Element>();
    const stalls: number[] = [];
    const inside: string[] = [];
    /**
     * The element focus is on, inside any open shadow roots and frames of the page's origin, or
     * the frame itself where focus is on a frame's document and on no element in it.
     */
    const focused = (): Element | null => {
        let at = document.activeElement;
        for (;;) {
            while (at?.shadowRoot?.activeElement) at = at.shadowRoot.activeElement;
            const frame = at;
            const inner =
                frame !== null && holder(frame) && scopeIn(frame) !== undefined
                    ? reach(() => frame.contentDocument)
                    : undefined;
            const within = inner?.activeElement ?? null;
            if (inner === undefined || inner === null || within === null) return at;
            if (within === inner.body || within === inner.documentElement) return at;
            at = within;
        }
    };
    /** The name the record gives an element, by the document it belongs to. */
    const named = (element: Element): string =>
        (reach(() => element.ownerDocument.defaultView?.tabScope) ?? scope).name(element);
    const complete = () => tabbable.every((stop) => reached.has(stop));
    // What a Tab did, read as the next begins or the walk is read: focus left the document, from
    // an element or from the page itself, moved onto a frame with no stop inside, or stayed where
    // it was, inside a frame too.
    const finish = () => {
        if (tabs === 0 || landed) return;
        const active = document.activeElement;
        const now = focused();
        const left =
            (!document.hasFocus() && !(active instanceof HTMLIFrameElement)) ||
            ((active === null || active === document.body) &&
                before !== null &&
                before !== document.body);
        if (left) wrapped ||= complete();
        else if (now !== null && frameOf(now) && now !== before) reached.add(now);
        else stalls.push(tabs);
    };
    window.tabRecorder = {
        tab: () => {
            finish();
            tabs += 1;
            landed = false;
            before = focused();
        },
        land: (target, insideInert, name) => {
            if (tabs > 0) {
                landed = true;
                const back = target === first;
                first ??= target;
                reached.add(target);
                if (back) wrapped ||= complete();
            }
            if (insideInert)
                inside.push(
                    `${tabs === 0 ? 'before the first Tab' : `tab stop ${String(tabs)}`}: ${name}`
                );
        },
        count: () => {
            // Each count begins a walk of its own, from a clean record.
            tabs = 0;
            first = undefined;
            wrapped = false;
            landed = false;
            before = null;
            reached.clear();
            stalls.length = 0;
            if (walked) inside.length = 0;
            walked = true;
            tabbable = stops();
            // A walk begins where the page put focus, and counts that element as its first where it
            // is a stop. Begun on focus on no stop, it takes one more press to come back round.
            const start = focused();
            if (start !== null && start !== document.body && tabbable.includes(start)) {
                first = start;
                reached.add(start);
            }
            const away = start !== null && start !== document.body && !tabbable.includes(start);
            return tabbable.length + 1 + (away ? 1 : 0);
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
                missed: tabbable.filter((stop) => !reached.has(stop)).map(named),
                extra: [...reached].filter((stop) => !tabbable.includes(stop)).map(named),
                inside: [...inside],
                unread: unread().map(named),
            };
        },
    };
};

/**
 * Walks a page `recordTabs` was added to before it loaded: counts the stops the page holds, presses
 * Tab as many times as walks through them all and back round, or the number of times given, and
 * reads the record once.
 */
export const walkByTab = async (page: Page, presses?: number): Promise<TabWalk> => {
    const planned = await page.evaluate(() => {
        if (window.tabRecorder === undefined)
            throw new Error('expected the page to keep a record of its Tabs');
        return window.tabRecorder.count();
    });
    const pressed = presses ?? planned;
    for (let press = 0; press < pressed; press += 1) await page.keyboard.press('Tab');
    const record = await page.evaluate(() => {
        if (window.tabRecorder === undefined)
            throw new Error('expected the page to keep a record of its Tabs');
        return window.tabRecorder.read();
    });
    return { ...record, pressed };
};
