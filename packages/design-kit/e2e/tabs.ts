import type { Page } from '@playwright/test';

/*
 * The recorder of a walk through a page by Tab, which the site's spec takes from here, since it
 * reads the page alone and imports nothing of the kit. Every press is the browser's own Tab, and the
 * page keeps the record, so a test asks the page once at the end rather than after every stop.
 */

/** What the page keeps as it is walked by Tab. */
export type TabRecord = {
    /** The Tabs the page heard. */
    tabs: number;
    /** Each Tab after which focus landed on an element or left the page. */
    moved: number[];
    /** The Tab that first brought focus back to an element it had reached, or out of the page. */
    wrappedAt: number | null;
    /** Each element focus landed on inside an inert container, named with the Tab that took it. */
    inside: string[];
};

declare global {
    interface Window {
        tabRecord?: TabRecord;
    }
}

/** What a walk by Tab found. */
export type TabWalk = {
    /** The Tabs the page heard. */
    readonly tabs: number;
    /** Each Tab before the walk wrapped that moved focus nowhere, as a trap on Tab leaves it. */
    readonly stalls: readonly number[];
    /** Each element focus landed on inside an inert container, named with the Tab that took it. */
    readonly inside: readonly string[];
};

/**
 * Keeps the record of a walk by Tab on the window as `tabRecord`. It runs in the browser, by
 * `addInitScript` before the page loads, so focus landing in an inert container while the page's
 * own scripts run is named too. It reads the element focus lands on from the event's path, so an
 * element inside a shadow root is read as itself, and an element counts as inside an inert
 * container where an ancestor in its own tree or around any shadow host it sits in is inert.
 */
export const recordTabs = (): void => {
    const record: TabRecord = { tabs: 0, moved: [], wrappedAt: null, inside: [] };
    window.tabRecord = record;
    const reached = new WeakSet<Element>();
    const move = (wrapped: boolean) => {
        if (record.moved.at(-1) !== record.tabs) record.moved.push(record.tabs);
        if (wrapped && record.wrappedAt === null) record.wrappedAt = record.tabs;
    };
    const inert = (element: Element): boolean => {
        for (let at: Element | null = element; at !== null;) {
            if (at.closest('[inert]') !== null) return true;
            const root = at.getRootNode();
            at = root instanceof ShadowRoot ? root.host : null;
        }
        return false;
    };
    window.addEventListener(
        'keydown',
        (event) => {
            if (event.key === 'Tab') record.tabs += 1;
        },
        true
    );
    window.addEventListener(
        'focusin',
        (event) => {
            const [target] = event.composedPath();
            if (!(target instanceof Element)) return;
            // Only what a Tab reached counts toward the walk, so focus a page set as it loaded is
            // not read as the walk coming back to where it began.
            if (record.tabs > 0) {
                move(reached.has(target));
                reached.add(target);
            }
            if (!inert(target)) return;
            const name = (target.getAttribute('aria-label') ?? target.textContent)
                .trim()
                .replace(/\s+/g, ' ')
                .slice(0, 40);
            const id = target.id === '' ? '' : `#${target.id}`;
            const when =
                record.tabs === 0 ? 'before the first Tab' : `tab stop ${String(record.tabs)}`;
            record.inside.push(`${when}: ${target.localName}${id} "${name}"`);
        },
        true
    );
    // Focus leaving the page for the browser's own controls is the end of one round of the walk.
    window.addEventListener('blur', () => {
        if (record.tabs > 0) move(true);
    });
};

/**
 * Presses Tab the number of times given in a page `recordTabs` was added to before it loaded, then
 * reads the record once.
 */
export const walkByTab = async (page: Page, presses: number): Promise<TabWalk> => {
    for (let press = 0; press < presses; press += 1) await page.keyboard.press('Tab');
    const record = await page.evaluate(() => window.tabRecord);
    if (record === undefined) throw new Error('expected the page to keep a record of its Tabs');
    const end = record.wrappedAt ?? record.tabs;
    const stalls = Array.from({ length: end }, (_, index) => index + 1).filter(
        (tab) => !record.moved.includes(tab)
    );
    return { tabs: record.tabs, stalls, inside: record.inside };
};
