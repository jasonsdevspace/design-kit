import { expect, type Page, test } from '@playwright/test';

import { bundle } from './bundle.js';
import { servePage, stillClock, tabKey } from './page.js';

/*
 * Focus moved by `keepFocus` and `useKeptFocus` once a later change takes away the control that had
 * it inside a watched part, in Chromium, WebKit and Firefox: a removal lands on the target, then a
 * fallback, then the main content in the part's own root and never the host page's, a control made
 * hidden, inert or disabled lands too, a control a keyed reorder moved takes focus back, focus the
 * visitor moved out of the part first or during the wait stays, a page's own `moveFocus` for the
 * same change wins, a request asked within a second takes the place it landed on while a key press
 * or a second ends that, the innermost of nested parts keeps the control, an open and a closed
 * shadow root find their own heading, a part moved into one after the watch among them, a fallback
 * behind a modal dialog is passed over, and a page gone out of sight before the landing and a
 * signal aborted before it move nothing, as does a change after the page aborts the watch, and a
 * widget whose host went with focus inside when its watch is let go later, an answer draws inside
 * its part or the part is emptied and let go. A part removed whole with focus inside it, alone or
 * with an ancestor, in the frame after a control in it went, or from a shadow root, goes on to the
 * first place outside it in its own root, and one inside an outer watched part goes on to the outer
 * part's places, unless that watch was taken down before the part went, and one removed by itself
 * does too, a part removed from an app frame's body or a widget's main content lands there, never
 * to those of a watched part on a widget's host page, while focus elsewhere, the page's own request
 * and the watch called off as the part goes are kept. In WebKit, a click that leaves a button
 * without focus moves nothing. With React, a `useArrivalFocus` view drawn in a transition after the
 * landing still takes focus, a part that unmounts with focus inside it goes on to its fallback, the
 * hook finds its target in a shadow root its part was moved into, and it reads a target changed
 * since without attaching again. A Control key pressed alone during the wait still lands while a
 * Tab keeps focus where it went, a control the page moved out of the part is passed over, a `main`
 * put in place of the one around a part taken away takes focus, focus moving between controls of a
 * part observes nothing again, and a landing handed on whose frames never come is let go.
 *
 * A browser run headless cannot be sent out of sight, so the test that needs it sets what
 * `document.hidden` and `document.visibilityState` read and sends the event itself, as the focus
 * spec does.
 */

const BODY =
    '<main id="main" tabindex="-1"><h1 id="page-heading" tabindex="-1">Mugs</h1>' +
    '<section id="filters"><h2 id="filters-heading" tabindex="-1">Filters</h2>' +
    '<div id="inner"><button type="button" id="blue">Blue</button></div>' +
    '<button type="button" id="ceramic">Ceramic</button></section>' +
    '<h2 id="results-heading" tabindex="-1">Results</h2>' +
    '<button type="button" id="outside">Outside</button>' +
    '<h2 id="widget-heading" tabindex="-1">The page’s own heading</h2>' +
    '<div id="host"></div></main>';

const SCRIPT = `import { keepFocus, moveFocus } from './controls.js';
window.keepFocus = keepFocus;
window.moveFocus = moveFocus;
window.$ = (selector) => document.querySelector(selector);
window.focused = [];
document.addEventListener('focusin', (event) => {
    const element = event.composedPath()[0];
    window.focused.push(element.id || element.localName);
});
window.outOfSight = (hidden) => {
    Object.defineProperty(document, 'hidden', { value: hidden, configurable: true });
    const state = hidden ? 'hidden' : 'visible';
    Object.defineProperty(document, 'visibilityState', { value: state, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
};
window.inSight = () => {
    delete document.hidden;
    delete document.visibilityState;
};
window.ready = true;`;

type Target = string | Element | (() => Element | null) | null;
type Kept = {
    keepFocus: (
        part: Element,
        target: Target,
        options?: {
            fallbacks?: readonly Target[];
            preventScroll?: boolean | 'fallbacks';
            signal?: AbortSignal;
        }
    ) => () => void;
    moveFocus: (target: Target, options?: { from?: Element | null }) => () => void;
    $: (selector: string) => HTMLElement;
    focused: string[];
    outOfSight: (hidden: boolean) => void;
    inSight: () => void;
    root?: ShadowRoot;
};

const open = async (page: Page) => {
    await servePage(page, { title: 'Kept focus', body: BODY, script: SCRIPT });
    await page.waitForFunction(() => 'ready' in window);
};

/**
 * Waits past the moment a kept part lands, a task after the second frame after the change, with a
 * frame and a task to spare, on the page's own frames rather than a fixed time.
 */
const pastLanding = (page: Page) =>
    page.evaluate(
        () =>
            new Promise<void>((resolve) => {
                const frame = (then: () => void) => requestAnimationFrame(() => then());
                frame(() => {
                    frame(() => {
                        frame(() => {
                            setTimeout(() => {
                                setTimeout(resolve);
                            });
                        });
                    });
                });
            })
    );

/** The id of what has focus, followed into the shadow root the page keeps, open or closed. */
const focusedId = (page: Page) =>
    page.evaluate(() => {
        const active = document.activeElement;
        const { root } = window as unknown as Kept;
        const inner = active?.id === 'host' ? root?.activeElement : null;
        const element = inner ?? active;
        if (!element) return '';
        return element.id === '' ? element.localName : element.id;
    });

/** Focuses the control given inside the part and takes it from the page, in one task. */
const focusThenRemove = (page: Page, selector: string) =>
    page.evaluate((control) => {
        const button = (window as unknown as Kept).$(control);
        button.focus();
        button.remove();
    }, selector);

/**
 * Counts, as `window.observes`, each node a MutationObserver is asked to watch from here on, so a
 * test finds a watch that reads its part again.
 */
const countObserves = (page: Page) =>
    page.evaluate(() => {
        const counted = window as unknown as { observes: number };
        counted.observes = 0;
        const own = Object.getOwnPropertyDescriptor(MutationObserver.prototype, 'observe');
        const observe = own?.value as MutationObserver['observe'];
        MutationObserver.prototype.observe = function (
            this: MutationObserver,
            ...given: Parameters<MutationObserver['observe']>
        ) {
            counted.observes += 1;
            observe.apply(this, given);
        };
    });

/** How many nodes a MutationObserver was asked to watch since `countObserves`. */
const observes = (page: Page) =>
    page.evaluate(() => (window as unknown as { observes: number }).observes);

/**
 * Holds the page's frames from here on until `window.release` runs those not canceled, so a real
 * key press comes while a landing waits.
 */
const holdFrames = (page: Page) =>
    page.evaluate(() => {
        const held = new Map<number, FrameRequestCallback>();
        const request = window.requestAnimationFrame.bind(window);
        const cancel = window.cancelAnimationFrame.bind(window);
        // Far past any frame the page has asked for, so a held frame is never one of its own.
        let next = 1_000_000;
        window.requestAnimationFrame = (callback) => {
            next += 1;
            held.set(next, callback);
            return next;
        };
        window.cancelAnimationFrame = (frame) => {
            if (!held.delete(frame)) cancel(frame);
        };
        (window as unknown as { release: () => void }).release = () => {
            window.requestAnimationFrame = request;
            window.cancelAnimationFrame = cancel;
            for (const callback of held.values()) request(callback);
            held.clear();
        };
    });

test.describe('a part that keeps focus', () => {
    test('moves focus to the target once the focused control is removed', async ({ page }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'filters-heading', { fallbacks: ['results-heading'] });
        });
        await focusThenRemove(page, '#blue');
        await expect(page.locator('#filters-heading')).toBeFocused();
    });

    test('goes on to a fallback where the target is gone', async ({ page }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'missing', { fallbacks: ['results-heading'] });
        });
        await focusThenRemove(page, '#blue');
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    test('goes on to the main content where the target and fallbacks are gone', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'missing', { fallbacks: ['also-missing'] });
        });
        await focusThenRemove(page, '#blue');
        await expect(page.locator('#main')).toBeFocused();
    });

    test("goes to the main content in a widget's own root, never the host page's", async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const kept = window as unknown as Kept;
            const root = kept.$('#host').attachShadow({ mode: 'open' });
            root.innerHTML =
                '<main id="widget-main" tabindex="-1"><div id="part">' +
                '<button type="button" id="inside">Inside</button></div></main>';
            kept.root = root;
            kept.keepFocus(root.querySelector('#part') as Element, 'missing');
            const inside = root.querySelector<HTMLElement>('#inside');
            inside?.focus();
            inside?.remove();
        });
        await expect.poll(() => focusedId(page)).toBe('widget-main');
    });

    test("leaves focus on the body where a widget's root holds no home of its own", async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const kept = window as unknown as Kept;
            const root = kept.$('#host').attachShadow({ mode: 'open' });
            root.innerHTML =
                '<div id="part"><button type="button" id="inside">Inside</button></div>';
            kept.root = root;
            kept.keepFocus(root.querySelector('#part') as Element, 'missing');
            const inside = root.querySelector<HTMLElement>('#inside');
            inside?.focus();
            inside?.remove();
        });
        await pastLanding(page);
        expect(await focusedId(page)).toBe('body');
    });

    for (const how of ['hidden', 'inert', 'disabled'] as const)
        test(`moves focus to the target once the focused control is made ${how}`, async ({
            page,
        }) => {
            await open(page);
            await page.evaluate((attribute) => {
                const { keepFocus, $ } = window as unknown as Kept;
                keepFocus($('#filters'), 'filters-heading');
                $('#blue').focus();
                $('#blue').setAttribute(attribute, '');
            }, how);
            await expect(page.locator('#filters-heading')).toBeFocused();
        });

    test('gives focus back to the control a keyed reorder moved', async ({ page }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'filters-heading');
            $('#blue').focus();
            $('#filters').append($('#blue'));
        });
        await pastLanding(page);
        await expect(page.locator('#blue')).toBeFocused();
        expect(await page.evaluate(() => (window as unknown as Kept).focused)).not.toContain(
            'filters-heading'
        );
    });

    test('leaves focus the visitor moved out of the part before the change', async ({ page }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'filters-heading');
            $('#blue').focus();
            $('#outside').focus();
            $('#blue').remove();
        });
        await pastLanding(page);
        await expect(page.locator('#outside')).toBeFocused();
    });

    test('leaves focus the visitor moves during the wait', async ({ page }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'filters-heading');
        });
        await focusThenRemove(page, '#blue');
        await page.locator('#outside').focus();
        await pastLanding(page);
        await expect(page.locator('#outside')).toBeFocused();
    });

    test('moves nothing for a click that leaves the button without focus', async ({
        page,
        browserName,
    }) => {
        test.skip(browserName !== 'webkit', 'Only Safari leaves a clicked button without focus');
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'filters-heading');
            // The main content takes no focus here, so a click has nothing around it to focus.
            $('#main').removeAttribute('tabindex');
            $('#blue').addEventListener('click', () => {
                $('#blue').remove();
            });
        });
        await page.locator('#blue').click();
        await pastLanding(page);
        expect(await focusedId(page)).toBe('body');
    });

    test("lets the page's own request for the same change win", async ({ page }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, moveFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'filters-heading');
            $('#blue').focus();
            $('#blue').remove();
            moveFocus('results-heading');
        });
        await expect(page.locator('#results-heading')).toBeFocused();
        await pastLanding(page);
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    test('hands the place it landed on to a request asked within a second', async ({ page }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'filters-heading');
        });
        await focusThenRemove(page, '#blue');
        await expect(page.locator('#filters-heading')).toBeFocused();
        // Asked as a late view asks, from where focus was before the landing, on the body.
        await page.evaluate(() => {
            (window as unknown as Kept).moveFocus('results-heading', { from: null });
        });
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    test("ends its stand-in at the visitor's next key press", async ({ page }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'filters-heading');
        });
        await focusThenRemove(page, '#blue');
        await expect(page.locator('#filters-heading')).toBeFocused();
        await page.keyboard.press('Shift');
        await page.evaluate(() => {
            (window as unknown as Kept).moveFocus('results-heading', { from: null });
        });
        await pastLanding(page);
        await expect(page.locator('#filters-heading')).toBeFocused();
    });

    test('ends its stand-in a second after it lands', async ({ page }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'filters-heading');
        });
        await focusThenRemove(page, '#blue');
        await expect(page.locator('#filters-heading')).toBeFocused();
        // A request asked more than a second after the landing, on the page's own timer.
        await page.evaluate(
            () =>
                new Promise<void>((resolve) => {
                    setTimeout(() => {
                        (window as unknown as Kept).moveFocus('results-heading', { from: null });
                        resolve();
                    }, 1100);
                })
        );
        await pastLanding(page);
        await expect(page.locator('#filters-heading')).toBeFocused();
    });

    test('leaves the control to the innermost watched part around it', async ({ page }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'results-heading');
            keepFocus($('#inner'), 'filters-heading');
        });
        await focusThenRemove(page, '#blue');
        await expect(page.locator('#filters-heading')).toBeFocused();
        await pastLanding(page);
        await expect(page.locator('#filters-heading')).toBeFocused();
    });

    for (const mode of ['open', 'closed'] as const)
        test(`finds its own heading inside a ${mode} shadow root`, async ({ page }) => {
            await open(page);
            await page.evaluate((shadow) => {
                const kept = window as unknown as Kept;
                const root = kept.$('#host').attachShadow({ mode: shadow });
                root.innerHTML =
                    '<h2 id="widget-heading" tabindex="-1">Results</h2>' +
                    '<div id="part"><button type="button" id="inside">Inside</button></div>';
                kept.root = root;
                kept.keepFocus(root.querySelector('#part') as Element, 'widget-heading');
                const inside = root.querySelector<HTMLElement>('#inside');
                inside?.focus();
                inside?.remove();
            }, mode);
            await expect.poll(() => focusedId(page)).toBe('widget-heading');
            // The widget's own heading, not the page's that shares its id.
            await expect(page.locator('main > #widget-heading')).not.toBeFocused();
        });

    test('passes over a fallback behind a modal dialog', async ({ page }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            document.body.insertAdjacentHTML(
                'beforeend',
                '<dialog id="drawer"><h2 id="drawer-title" tabindex="-1">Filters</h2>' +
                    '<div id="drawer-part"><button type="button" id="red">Red</button></div></dialog>'
            );
            ($('#drawer') as HTMLDialogElement).showModal();
            keepFocus($('#drawer-part'), 'missing', {
                fallbacks: ['results-heading', 'drawer-title'],
            });
        });
        await focusThenRemove(page, '#red');
        await expect(page.locator('#drawer-title')).toBeFocused();
    });

    test('drops a landing where the page went out of sight before it', async ({ page }) => {
        await open(page);
        await page.evaluate(async () => {
            const { keepFocus, outOfSight, inSight, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'filters-heading');
            $('#blue').focus();
            $('#blue').remove();
            // The observer hears the removal in a microtask queued before this one, so the page
            // goes out of sight once the watch is waiting for its frames.
            await new Promise<void>((resolve) => {
                queueMicrotask(resolve);
            });
            outOfSight(true);
            outOfSight(false);
            inSight();
        });
        await pastLanding(page);
        expect(await focusedId(page)).toBe('body');
    });

    test('moves nothing once its signal aborts before the landing', async ({ page }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            const controller = new AbortController();
            keepFocus($('#filters'), 'filters-heading', { signal: controller.signal });
            $('#blue').focus();
            $('#blue').remove();
            controller.abort();
        });
        await pastLanding(page);
        expect(await focusedId(page)).toBe('body');
    });

    test('keeps a control a script focused before the part was watched', async ({ page }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            $('#blue').focus();
            keepFocus($('#filters'), 'filters-heading');
            $('#blue').remove();
        });
        await expect(page.locator('#filters-heading')).toBeFocused();
    });

    test('keeps a control the page focused by autofocus as it loaded', async ({ page }) => {
        await servePage(page, {
            title: 'Kept focus',
            body: BODY.replace('id="blue"', 'id="blue" autofocus'),
            script: SCRIPT,
        });
        await page.waitForFunction(() => 'ready' in window);
        await expect(page.locator('#blue')).toBeFocused();
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'filters-heading');
            $('#blue').remove();
        });
        await expect(page.locator('#filters-heading')).toBeFocused();
    });

    test('leaves a control focused before the watch to an inner part watched already', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#inner'), 'filters-heading');
            $('#blue').focus();
            keepFocus($('#filters'), 'results-heading');
            $('#blue').remove();
        });
        await expect(page.locator('#filters-heading')).toBeFocused();
        await pastLanding(page);
        await expect(page.locator('#filters-heading')).toBeFocused();
    });

    test('lands in a part inside a frame of the page’s own origin', async ({ page }) => {
        await open(page);
        await page.evaluate(async () => {
            const { keepFocus } = window as unknown as Kept;
            const frame = document.createElement('iframe');
            frame.srcdoc =
                '<main><h2 id="frame-heading" tabindex="-1">Results</h2><div id="part">' +
                '<button type="button" id="inside">Inside</button></div></main>';
            const loaded = new Promise((resolve) => {
                frame.addEventListener('load', resolve, { once: true });
            });
            document.body.append(frame);
            await loaded;
            const inner = frame.contentDocument as Document;
            keepFocus(inner.querySelector('#part') as Element, 'frame-heading');
            const inside = inner.querySelector<HTMLElement>('#inside');
            inside?.focus();
            inside?.remove();
        });
        await expect(page.frameLocator('iframe').locator('#frame-heading')).toBeFocused();
    });

    test('goes on to a fallback outside the part where the page takes it away in the next frame', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'filters-heading', { fallbacks: ['results-heading'] });
            $('#blue').focus();
            $('#blue').remove();
            requestAnimationFrame(() => {
                $('#filters').remove();
            });
        });
        await pastLanding(page);
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    test('moves focus to a fallback outside the part once the whole part is removed', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'filters-heading', { fallbacks: ['results-heading'] });
            $('#blue').focus();
            $('#filters').remove();
        });
        await pastLanding(page);
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    test('moves focus to a fallback outside the part once an element around it is removed', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#inner'), 'filters-heading', { fallbacks: ['results-heading'] });
            $('#blue').focus();
            $('#filters').remove();
        });
        await pastLanding(page);
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    test("finds a fallback in a widget's own root once its part is removed from it", async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const kept = window as unknown as Kept;
            const root = kept.$('#host').attachShadow({ mode: 'open' });
            root.innerHTML =
                '<h2 id="results-heading" tabindex="-1">Results</h2><div id="part">' +
                '<h3 id="part-heading" tabindex="-1">Filters</h3>' +
                '<button type="button" id="inside">Inside</button></div>';
            kept.root = root;
            const part = root.querySelector('#part') as Element;
            kept.keepFocus(part, 'part-heading', { fallbacks: ['results-heading'] });
            root.querySelector<HTMLElement>('#inside')?.focus();
            part.remove();
        });
        await expect.poll(() => focusedId(page)).toBe('results-heading');
        // The widget's own heading, not the page's that shares its id.
        await expect(page.locator('main > #results-heading')).not.toBeFocused();
    });

    test("goes on to an outer part's fallback once it is removed with focus in an inner part", async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'filters-heading', { fallbacks: ['results-heading'] });
            keepFocus($('#inner'), 'filters-heading');
            $('#blue').focus();
            $('#filters').remove();
        });
        await pastLanding(page);
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    test('leaves out the places of an outer watch the page called off before the removal', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            const stop = keepFocus($('#filters'), 'filters-heading', {
                fallbacks: ['results-heading'],
            });
            stop();
            keepFocus($('#inner'), 'filters-heading');
            $('#blue').focus();
            $('#filters').remove();
        });
        await pastLanding(page);
        // The main content around where the part was, never the fallback the outer watch named.
        expect(await focusedId(page)).toBe('main');
    });

    test('keeps the places of an outer watch let go by the same removal', async ({ page }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            const controller = new AbortController();
            keepFocus($('#filters'), 'filters-heading', {
                fallbacks: ['results-heading'],
                signal: controller.signal,
            });
            keepFocus($('#inner'), 'filters-heading');
            $('#blue').focus();
            $('#filters').remove();
            controller.abort();
        });
        await pastLanding(page);
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    test("never sends a widget's focus to a place a watched part of the host page names", async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const kept = window as unknown as Kept;
            const root = kept.$('#host').attachShadow({ mode: 'open' });
            root.innerHTML =
                '<div id="part"><button type="button" id="inside">Inside</button></div>';
            kept.root = root;
            const part = root.querySelector('#part') as Element;
            kept.keepFocus(kept.$('#main'), 'page-heading');
            kept.keepFocus(part, 'missing');
            const inside = root.querySelector<HTMLElement>('#inside');
            inside?.focus();
            inside?.remove();
        });
        await pastLanding(page);
        expect(await focusedId(page)).toBe('body');
    });

    test("moves nothing where a widget's host went with focus inside long before its watch is let go", async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const kept = window as unknown as Kept & { later?: AbortController };
            const root = kept.$('#host').attachShadow({ mode: 'open' });
            root.innerHTML =
                '<div id="part"><button type="button" id="inside">Inside</button></div>';
            kept.root = root;
            kept.later = new AbortController();
            kept.keepFocus(root.querySelector('#part') as Element, 'missing', {
                fallbacks: ['results-heading'],
                signal: kept.later.signal,
            });
            root.querySelector<HTMLElement>('#inside')?.focus();
            kept.$('#host').remove();
        });
        await pastLanding(page);
        await page.evaluate(() => {
            (window as unknown as { later: AbortController }).later.abort();
        });
        await pastLanding(page);
        expect(await focusedId(page)).toBe('body');
    });

    test("goes on to an outer part's fallback once an inner part is removed by itself", async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'missing', { fallbacks: ['results-heading'] });
            keepFocus($('#inner'), 'missing');
            $('#blue').focus();
            $('#inner').remove();
        });
        await pastLanding(page);
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    test("goes to the app frame's body that held a part once the part is removed", async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            document.body.insertAdjacentHTML(
                'beforeend',
                '<div class="dk-app"><div class="dk-app-body" id="app-body" tabindex="-1">' +
                    '<div id="app-part"><button type="button" id="app-button">Blue</button>' +
                    '</div></div></div>'
            );
            keepFocus($('#app-part'), 'missing');
            $('#app-button').focus();
            $('#app-part').remove();
        });
        await pastLanding(page);
        await expect(page.locator('#app-body')).toBeFocused();
    });

    test("goes to the main content in a widget's own root once its part is removed", async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const kept = window as unknown as Kept;
            const root = kept.$('#host').attachShadow({ mode: 'open' });
            root.innerHTML =
                '<main id="widget-main" tabindex="-1"><div id="part">' +
                '<button type="button" id="inside">Inside</button></div></main>';
            kept.root = root;
            const part = root.querySelector('#part') as Element;
            kept.keepFocus(part, 'missing');
            root.querySelector<HTMLElement>('#inside')?.focus();
            part.remove();
        });
        await expect.poll(() => focusedId(page)).toBe('widget-main');
    });

    test("moves nothing where an answer draws inside a part whose widget's host went long before", async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const kept = window as unknown as Kept & { part?: Element };
            const root = kept.$('#host').attachShadow({ mode: 'open' });
            root.innerHTML =
                '<div id="part"><button type="button" id="inside">Inside</button></div>';
            kept.root = root;
            kept.part = root.querySelector('#part') as Element;
            kept.keepFocus(kept.part, 'missing', { fallbacks: ['results-heading'] });
            root.querySelector<HTMLElement>('#inside')?.focus();
            kept.$('#host').remove();
        });
        await pastLanding(page);
        await page.evaluate(() => {
            const { part } = window as unknown as { part: Element };
            part.replaceChildren(document.createElement('p'));
        });
        await pastLanding(page);
        expect(await focusedId(page)).toBe('body');
    });

    test("moves nothing where a part whose widget's host went long before is emptied, then let go", async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const kept = window as unknown as Kept & { part?: Element; later?: AbortController };
            const root = kept.$('#host').attachShadow({ mode: 'open' });
            root.innerHTML =
                '<div id="part"><button type="button" id="inside">Inside</button></div>';
            kept.root = root;
            kept.part = root.querySelector('#part') as Element;
            kept.later = new AbortController();
            kept.keepFocus(kept.part, 'missing', {
                fallbacks: ['results-heading'],
                signal: kept.later.signal,
            });
            root.querySelector<HTMLElement>('#inside')?.focus();
            kept.$('#host').remove();
        });
        await pastLanding(page);
        await page.evaluate(() => {
            const { part, later } = window as unknown as { part: Element; later: AbortController };
            part.replaceChildren();
            later.abort();
        });
        await pastLanding(page);
        expect(await focusedId(page)).toBe('body');
    });

    test('leaves out the places of an outer watch let go while its part was away and then put back', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(async () => {
            const { keepFocus, $ } = window as unknown as Kept;
            const controller = new AbortController();
            const filters = $('#filters');
            keepFocus(filters, 'missing', {
                fallbacks: ['results-heading'],
                signal: controller.signal,
            });
            filters.remove();
            controller.abort();
            // Past the microtask the watch is taken down in.
            await new Promise<void>((resolve) => {
                setTimeout(resolve);
            });
            $('#main').prepend(filters);
            keepFocus($('#inner'), 'missing');
            $('#blue').focus();
            $('#blue').remove();
        });
        await pastLanding(page);
        // The main content around the part, never the fallback the watch let go named.
        expect(await focusedId(page)).toBe('main');
    });

    test("finds its own heading in a widget's shadow root it was moved into after the watch", async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const kept = window as unknown as Kept;
            const part = document.createElement('div');
            part.innerHTML = '<button type="button" id="inside">Inside</button>';
            kept.keepFocus(part, 'widget-heading');
            const root = kept.$('#host').attachShadow({ mode: 'open' });
            root.innerHTML = '<h2 id="widget-heading" tabindex="-1">Results</h2>';
            kept.root = root;
            root.append(part);
            const inside = root.querySelector<HTMLElement>('#inside');
            inside?.focus();
            inside?.remove();
        });
        await expect.poll(() => focusedId(page)).toBe('widget-heading');
        // The widget's own heading, not the page's that shares its id.
        await expect(page.locator('main > #widget-heading')).not.toBeFocused();
    });

    test('starts nothing again where the page aborts the watch and then removes the control', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(async () => {
            const { keepFocus, $ } = window as unknown as Kept;
            const controller = new AbortController();
            keepFocus($('#filters'), 'filters-heading', { signal: controller.signal });
            $('#blue').focus();
            controller.abort();
            $('#blue').remove();
            // A task on, past the teardown and the microtask Chromium's focusout queues, a change
            // elsewhere on the page.
            await new Promise<void>((resolve) => {
                setTimeout(resolve);
            });
            $('#main').append(document.createElement('p'));
        });
        await pastLanding(page);
        expect(await focusedId(page)).toBe('body');
    });

    test('leaves focus where it is when the whole part is removed with focus elsewhere', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'filters-heading', { fallbacks: ['results-heading'] });
            $('#blue').focus();
            $('#outside').focus();
            $('#filters').remove();
        });
        await pastLanding(page);
        await expect(page.locator('#outside')).toBeFocused();
    });

    test("lets the page's own request win as it removes the whole part", async ({ page }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, moveFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'filters-heading', { fallbacks: ['results-heading'] });
            $('#blue').focus();
            $('#filters').remove();
            moveFocus('page-heading');
        });
        await expect(page.locator('#page-heading')).toBeFocused();
        await pastLanding(page);
        await expect(page.locator('#page-heading')).toBeFocused();
    });

    test('moves nothing where the page calls the watch off once the whole part is removed', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(async () => {
            const { keepFocus, $ } = window as unknown as Kept;
            const stop = keepFocus($('#filters'), 'filters-heading', {
                fallbacks: ['results-heading'],
            });
            $('#blue').focus();
            $('#filters').remove();
            // The observer hears the removal in a microtask queued before this one, so the watch
            // is called off once its landing waits.
            await new Promise<void>((resolve) => {
                queueMicrotask(resolve);
            });
            stop();
        });
        await pastLanding(page);
        expect(await focusedId(page)).toBe('body');
    });

    /** How many times the observers made from here on have called back. */
    const countCallbacks = (page: Page) =>
        page.evaluate(() => {
            const counted = window as unknown as { callbacks: number };
            counted.callbacks = 0;
            const Observer = MutationObserver;
            window.MutationObserver = class extends Observer {
                constructor(callback: MutationCallback) {
                    super((records, observer) => {
                        counted.callbacks += 1;
                        callback(records, observer);
                    });
                }
            };
        });
    const callbacks = (page: Page) =>
        page.evaluate(() => (window as unknown as { callbacks: number }).callbacks);

    test('hears no change while nothing in the part has focus, or once focus moved on', async ({
        page,
    }) => {
        await open(page);
        await countCallbacks(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'filters-heading');
            $('#filters').append(document.createElement('p'));
            $('#main').append(document.createElement('p'));
        });
        await pastLanding(page);
        expect(await callbacks(page)).toBe(0);
        await page.evaluate(() => {
            const { $ } = window as unknown as Kept;
            $('#blue').focus();
            $('#outside').focus();
        });
        await page.evaluate(() => {
            const { $ } = window as unknown as Kept;
            $('#filters').append(document.createElement('p'));
            $('#main').append(document.createElement('p'));
        });
        await pastLanding(page);
        expect(await callbacks(page)).toBe(0);
        await expect(page.locator('#outside')).toBeFocused();
    });

    test('keeps a control focused once its part was taken away, changed and put back', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(async () => {
            const { keepFocus, $ } = window as unknown as Kept;
            const filters = $('#filters');
            keepFocus(filters, 'filters-heading');
            filters.remove();
            filters.append(document.createElement('p'));
            await new Promise<void>((resolve) => {
                setTimeout(resolve);
            });
            $('#main').prepend(filters);
            $('#blue').focus();
            $('#blue').remove();
        });
        await expect(page.locator('#filters-heading')).toBeFocused();
    });

    for (const called of [false, true])
        test(`${called ? 'moves nothing where' : 'lands where'} the page ${called ? 'calls the watch off after' : 'leaves'} the landing its abort handed on`, async ({
            page,
        }) => {
            await open(page);
            await page.evaluate(async (stopping) => {
                const { keepFocus, $ } = window as unknown as Kept;
                const controller = new AbortController();
                const stop = keepFocus($('#filters'), 'filters-heading', {
                    fallbacks: ['results-heading'],
                    signal: controller.signal,
                });
                $('#blue').focus();
                $('#filters').remove();
                controller.abort();
                // Past the microtask the teardown runs in, which hands the landing on.
                await new Promise<void>((resolve) => {
                    queueMicrotask(resolve);
                });
                await new Promise<void>((resolve) => {
                    queueMicrotask(resolve);
                });
                if (stopping) stop();
            }, called);
            await pastLanding(page);
            if (called) expect(await focusedId(page)).toBe('body');
            else await expect(page.locator('#results-heading')).toBeFocused();
        });

    test("finds an outer part's fallback in the shadow root both parts were moved into", async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const kept = window as unknown as Kept;
            const filters = kept.$('#filters');
            kept.keepFocus(filters, 'missing', { fallbacks: ['results-heading'] });
            kept.keepFocus(kept.$('#inner'), 'missing');
            const root = kept.$('#host').attachShadow({ mode: 'open' });
            root.innerHTML = '<h2 id="results-heading" tabindex="-1">Results</h2>';
            kept.root = root;
            root.append(filters);
            const blue = root.querySelector<HTMLElement>('#blue');
            blue?.focus();
            blue?.remove();
        });
        await expect.poll(() => focusedId(page)).toBe('results-heading');
        // The widget's own heading, never the page's that shares its id.
        await expect(page.locator('main > #results-heading')).not.toBeFocused();
    });

    test('finds its place in the root a part was moved into while its landing waited', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(async () => {
            const kept = window as unknown as Kept;
            const inner = kept.$('#inner');
            kept.keepFocus(inner, 'missing', { fallbacks: ['results-heading'] });
            const root = kept.$('#host').attachShadow({ mode: 'open' });
            root.innerHTML = '<h2 id="results-heading" tabindex="-1">Results</h2>';
            kept.root = root;
            kept.$('#blue').focus();
            inner.remove();
            await new Promise<void>((resolve) => {
                requestAnimationFrame(() => {
                    resolve();
                });
            });
            // Put into the widget without the control, which can no longer take focus back.
            inner.replaceChildren();
            root.append(inner);
        });
        await expect.poll(() => focusedId(page)).toBe('results-heading');
        await expect(page.locator('main > #results-heading')).not.toBeFocused();
    });

    /** Puts the blue button in an open shadow root inside the inner part, and keeps the root. */
    const nestBlue = (page: Page) =>
        page.evaluate(() => {
            const kept = window as unknown as Kept;
            const inner = kept.$('#inner');
            const root = inner.attachShadow({ mode: 'open' });
            root.append(kept.$('#blue'));
            kept.root = root;
            kept.keepFocus(kept.$('#filters'), 'filters-heading');
            root.querySelector<HTMLElement>('#blue')?.focus();
        });

    test('lands once the control is removed inside an open shadow root in the part', async ({
        page,
    }) => {
        await open(page);
        await nestBlue(page);
        await page.evaluate(() => {
            (window as unknown as Kept).root?.querySelector('#blue')?.remove();
        });
        await expect(page.locator('#filters-heading')).toBeFocused();
    });

    test('lands for a removal inside an open shadow root in the part, and not again for a later change', async ({
        page,
    }) => {
        await open(page);
        await nestBlue(page);
        await page.evaluate(() => {
            (window as unknown as Kept).root?.querySelector('#blue')?.remove();
        });
        await pastLanding(page);
        // The landing came for the removal, before any later change.
        await expect(page.locator('#filters-heading')).toBeFocused();
        await page.evaluate(() => {
            const { $ } = window as unknown as Kept;
            $(':focus').blur();
            $('#main').append(document.createElement('p'));
            $('#filters').append(document.createElement('p'));
        });
        await pastLanding(page);
        expect(await focusedId(page)).toBe('body');
        const focused = await page.evaluate(() => (window as unknown as Kept).focused);
        expect(focused.filter((id) => id === 'filters-heading')).toHaveLength(1);
    });

    test('lands once for a new loss while a landing waits', async ({ page }) => {
        await open(page);
        await page.evaluate(async () => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'filters-heading');
            $('#blue').focus();
            $('#blue').remove();
            await new Promise<void>((resolve) => {
                requestAnimationFrame(() => {
                    resolve();
                });
            });
            $('#ceramic').focus();
            $('#ceramic').remove();
        });
        await pastLanding(page);
        await expect(page.locator('#filters-heading')).toBeFocused();
        const focused = await page.evaluate(() => (window as unknown as Kept).focused);
        expect(focused.filter((id) => id === 'filters-heading')).toHaveLength(1);
    });

    test('keeps watching a part moved with focus inside, by moveBefore where the browser has it', async ({
        page,
    }) => {
        await open(page);
        const kept = await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#inner'), 'missing', { fallbacks: ['results-heading'] });
            $('#blue').focus();
            const box = document.createElement('div');
            box.id = 'box';
            $('#main').append(box);
            const moves = 'moveBefore' in Element.prototype;
            // A browser without moveBefore drops focus as appendChild moves the part.
            if (moves) box.moveBefore($('#inner'), null);
            else box.append($('#inner'));
            return moves;
        });
        await pastLanding(page);
        // moveBefore keeps focus, so nothing lands, while appendChild's loss gives it back.
        await expect(page.locator('#blue')).toBeFocused();
        const focused = await page.evaluate(() => (window as unknown as Kept).focused);
        expect(focused.filter((id) => id === 'blue')).toHaveLength(kept ? 1 : 2);
        await page.evaluate(() => {
            (window as unknown as Kept).$('#inner').remove();
        });
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    test('goes on to the fallback of an outer part watched after focus came into an inner one', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#inner'), 'missing');
            $('#blue').focus();
            keepFocus($('#filters'), 'missing', { fallbacks: ['results-heading'] });
            $('#filters').remove();
        });
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    test('lands where the press that took the part away was heard by the page first', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#inner'), 'missing', { fallbacks: ['results-heading'] });
            window.addEventListener(
                'keydown',
                (event) => {
                    if (event.key === 'Escape') $('#inner').remove();
                },
                { capture: true }
            );
        });
        await page.locator('#blue').focus();
        await page.keyboard.press('Escape');
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    test('lands where a class hides the control as a row beside it goes', async ({ page }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            document.head.insertAdjacentHTML('beforeend', '<style>.gone { display: none }</style>');
            keepFocus($('#filters'), 'filters-heading');
            $('#blue').focus();
            $('#inner').classList.add('gone');
            $('#ceramic').remove();
        });
        await expect(page.locator('#filters-heading')).toBeFocused();
    });

    test('lands in its usual wait while the part keeps drawing rows', async ({ page }) => {
        await open(page);
        const [landed, ended] = await page.evaluate(
            () =>
                new Promise<[number, number]>((resolve) => {
                    const { keepFocus, $ } = window as unknown as Kept;
                    let landedAt = Infinity;
                    $('#filters-heading').addEventListener('focus', () => {
                        landedAt = performance.now();
                    });
                    keepFocus($('#filters'), 'filters-heading');
                    $('#blue').focus();
                    $('#blue').remove();
                    const ends = performance.now() + 500;
                    // A row drawn in the part every frame for half a second, as a stream does.
                    const draw = () => {
                        if (performance.now() >= ends) {
                            resolve([landedAt, ends]);
                            return;
                        }
                        $('#filters').append(document.createElement('p'));
                        requestAnimationFrame(draw);
                    };
                    requestAnimationFrame(draw);
                })
        );
        expect(landed).toBeLessThan(ended);
    });

    test('leaves focus the visitor moves in the frame of the part during the wait', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(async () => {
            const { keepFocus } = window as unknown as Kept;
            const frame = document.createElement('iframe');
            frame.srcdoc =
                '<main><h2 id="frame-heading" tabindex="-1">Results</h2><div id="part">' +
                '<button type="button" id="inside">Inside</button></div>' +
                '<button type="button" id="other">Other</button></main>';
            const loaded = new Promise((resolve) => {
                frame.addEventListener('load', resolve, { once: true });
            });
            document.body.append(frame);
            await loaded;
            const inner = frame.contentDocument as Document;
            keepFocus(inner.querySelector('#part') as Element, 'frame-heading');
            const inside = inner.querySelector<HTMLElement>('#inside');
            inside?.focus();
            inside?.remove();
            await new Promise<void>((resolve) => {
                queueMicrotask(resolve);
            });
            inner.querySelector<HTMLElement>('#other')?.focus();
        });
        await pastLanding(page);
        await expect(page.frameLocator('iframe').locator('#other')).toBeFocused();
    });

    test('drops a landing where the page went out of sight before a new loss asked again', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(async () => {
            const { keepFocus, outOfSight, inSight, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'filters-heading');
            const inner = $('#inner');
            $('#blue').focus();
            $('#blue').remove();
            await new Promise<void>((resolve) => {
                queueMicrotask(resolve);
            });
            outOfSight(true);
            outOfSight(false);
            inSight();
            // A node the lost control sat in goes too while the landing waits.
            inner.remove();
        });
        await pastLanding(page);
        expect(await focusedId(page)).toBe('body');
    });

    test('reads nothing again for a change elsewhere on the page while it keeps a control', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'filters-heading');
            $('#blue').focus();
        });
        // A watch that reads its part again observes the part and each node around it again.
        await countObserves(page);
        await page.evaluate(() => {
            // A toast or a portal drawn at the end of the page.
            document.body.append(document.createElement('div'));
        });
        await pastLanding(page);
        expect(await observes(page)).toBe(0);
        await expect(page.locator('#blue')).toBeFocused();
    });

    test('lands on a page whose form is named host', async ({ page }) => {
        // A walk that read a document's host would never end, so the page would hang.
        test.setTimeout(15_000);
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            document.body.insertAdjacentHTML('beforeend', '<form name="host"></form>');
            // Focused first, so the watch walks out from the part to the page as it starts.
            $('#blue').focus();
            keepFocus($('#filters'), 'filters-heading');
            $('#outside').focus();
            $('#blue').focus();
            $('#blue').remove();
        });
        await expect(page.locator('#filters-heading')).toBeFocused();
    });

    test('lands where another part starts its watch in the task its control is hidden', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            $('#main').insertAdjacentHTML('beforeend', '<div id="elsewhere"></div>');
            keepFocus($('#filters'), 'filters-heading');
            $('#blue').focus();
            $('#inner').hidden = true;
            keepFocus($('#elsewhere'), 'results-heading');
        });
        await expect(page.locator('#filters-heading')).toBeFocused();
    });

    test('lands where an inner part starts its watch in the task its group is hidden', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'filters-heading');
            $('#blue').focus();
            $('#inner').hidden = true;
            // The outer watch lets the control go to the inner one only once its records are read.
            keepFocus($('#inner'), 'missing');
        });
        await expect(page.locator('#filters-heading')).toBeFocused();
    });

    test('leaves a watch alone where a part outside it starts its own', async ({ page }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            $('#main').insertAdjacentHTML('beforeend', '<div id="elsewhere"></div>');
            keepFocus($('#filters'), 'filters-heading');
            $('#blue').focus();
        });
        // A watch that reads its part again observes the part and each node around it again.
        await countObserves(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#elsewhere'), 'results-heading');
        });
        expect(await observes(page)).toBe(0);
        await expect(page.locator('#blue')).toBeFocused();
    });

    test('observes nothing again as focus moves between controls of the part', async ({ page }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'filters-heading');
            $('#blue').focus();
        });
        await countObserves(page);
        await page.evaluate(() => {
            (window as unknown as Kept).$('#ceramic').focus();
        });
        expect(await observes(page)).toBe(0);
        // The control focus moved to is the one kept.
        await page.evaluate(() => {
            (window as unknown as Kept).$('#ceramic').remove();
        });
        await expect(page.locator('#filters-heading')).toBeFocused();
    });

    test('lands for a removal inside an open shadow root focus moved into from another control in the part', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const kept = window as unknown as Kept;
            const root = kept.$('#inner').attachShadow({ mode: 'open' });
            root.append(kept.$('#blue'));
            kept.root = root;
            kept.keepFocus(kept.$('#filters'), 'filters-heading');
            kept.$('#ceramic').focus();
            root.querySelector<HTMLElement>('#blue')?.focus();
        });
        await page.evaluate(() => {
            (window as unknown as Kept).root?.querySelector('#blue')?.remove();
        });
        await expect(page.locator('#filters-heading')).toBeFocused();
    });

    test('passes over a control the page moved out of the part for the target', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            $('#main').insertAdjacentHTML('beforeend', '<ul id="list"></ul>');
            keepFocus($('#filters'), 'filters-heading');
            $('#blue').focus();
            $('#list').appendChild($('#blue'));
        });
        await expect(page.locator('#filters-heading')).toBeFocused();
    });

    test('goes to the main content a route change put in place of the one around the part', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'missing');
            $('#blue').focus();
            const next = document.createElement('main');
            next.id = 'next-main';
            next.tabIndex = -1;
            // The part goes with the main content around it.
            $('#main').replaceWith(next);
        });
        await expect(page.locator('#next-main')).toBeFocused();
    });

    test('lets a landing its teardown handed on go once its frames have not come in ten seconds', async ({
        page,
    }) => {
        await stillClock(page.clock);
        await open(page);
        await page.evaluate(() => {
            const kept = window as unknown as Kept & { frames: number[]; canceled: number[] };
            const { keepFocus, $ } = kept;
            kept.frames = [];
            kept.canceled = [];
            // Frames never come in a tab out of sight.
            window.requestAnimationFrame = () => kept.frames.push(kept.frames.length + 1);
            window.cancelAnimationFrame = (frame) => {
                kept.canceled.push(frame);
            };
            const controller = new AbortController();
            keepFocus($('#filters'), 'filters-heading', { signal: controller.signal });
            $('#blue').focus();
            $('#filters').remove();
            controller.abort();
        });
        const waiting = () =>
            page.evaluate(() => {
                const { frames, canceled } = window as unknown as {
                    frames: number[];
                    canceled: number[];
                };
                return frames.filter((frame) => !canceled.includes(frame)).length;
            });
        await page.clock.runFor(9000);
        expect(await waiting()).toBe(1);
        await page.clock.runFor(1500);
        expect(await waiting()).toBe(0);
    });

    test('goes on to a fallback once a drawer around the part is hidden', async ({ page }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            $('#main').insertAdjacentHTML(
                'beforeend',
                '<aside id="drawer"><div id="drawer-part">' +
                    '<button type="button" id="red">Red</button></div></aside>'
            );
            keepFocus($('#drawer-part'), 'missing', { fallbacks: ['results-heading'] });
            $('#red').focus();
            $('#drawer').hidden = true;
        });
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    test('gives focus back to its control once its part is appended into a shadow root', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const kept = window as unknown as Kept;
            kept.keepFocus(kept.$('#inner'), 'filters-heading');
            kept.$('#blue').focus();
            const root = kept.$('#host').attachShadow({ mode: 'open' });
            kept.root = root;
            root.append(kept.$('#inner'));
        });
        await pastLanding(page);
        expect(await page.evaluate(() => (window as unknown as Kept).root?.activeElement?.id)).toBe(
            'blue'
        );
        expect(await page.evaluate(() => (window as unknown as Kept).focused)).not.toContain(
            'filters-heading'
        );
    });

    for (const key of ['Control', 'Tab'])
        test(`${key === 'Tab' ? 'leaves focus where a Tab moved it' : 'lands where the visitor presses Control alone'} during the wait`, async ({
            page,
            browserName,
        }) => {
            await open(page);
            await page.evaluate(() => {
                const { keepFocus, $ } = window as unknown as Kept;
                keepFocus($('#filters'), 'filters-heading');
                $('#blue').focus();
            });
            await holdFrames(page);
            await page.evaluate(() => {
                (window as unknown as Kept).$('#blue').remove();
            });
            // A reader presses Control alone to stop speech, which moves nothing.
            await page.keyboard.press(key === 'Tab' ? tabKey(browserName) : key);
            const moved = await focusedId(page);
            await page.evaluate(() => {
                (window as unknown as { release: () => void }).release();
            });
            await pastLanding(page);
            if (key === 'Control') await expect(page.locator('#filters-heading')).toBeFocused();
            else {
                expect(moved).not.toBe('body');
                expect(await focusedId(page)).toBe(moved);
            }
        });

    test('keeps a control still focused through a change off its path', async ({ page }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'filters-heading');
            $('#blue').focus();
            $('#ceramic').remove();
        });
        await pastLanding(page);
        await expect(page.locator('#blue')).toBeFocused();
        await page.evaluate(() => {
            (window as unknown as Kept).$('#blue').remove();
        });
        await expect(page.locator('#filters-heading')).toBeFocused();
    });

    test('moves nothing for a control a class hid, where a change outside the part comes first', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(async () => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'filters-heading');
            $('#blue').focus();
            $('#blue').style.display = 'none';
            await new Promise<void>((resolve) => {
                requestAnimationFrame(() => {
                    resolve();
                });
            });
            // A change around the part that leaves the control alone, then its removal.
            $('#main').append(document.createElement('p'));
            await new Promise<void>((resolve) => {
                setTimeout(resolve);
            });
            $('#blue').remove();
        });
        await pastLanding(page);
        expect(await focusedId(page)).toBe('body');
    });

    test('drops a waiting landing where focus comes to a control inside the part', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'filters-heading');
            $('#blue').focus();
            $('#blue').remove();
            $('#ceramic').focus();
        });
        await pastLanding(page);
        await expect(page.locator('#ceramic')).toBeFocused();
        expect(await page.evaluate(() => (window as unknown as Kept).focused)).not.toContain(
            'filters-heading'
        );
    });

    test('hands the control to the outer part once the inner part is called off', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'results-heading');
            const stop = keepFocus($('#inner'), 'filters-heading');
            $('#blue').focus();
            stop();
            $('#blue').remove();
        });
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    test('lands on the target a part watched again names while its landing waits', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'filters-heading');
            $('#blue').focus();
            $('#blue').remove();
            keepFocus($('#filters'), 'results-heading');
        });
        await expect(page.locator('#results-heading')).toBeFocused();
    });
});

test.describe('a part React keeps focus in', () => {
    const apps = { production: '', strict: '' };

    test.beforeAll(async () => {
        test.setTimeout(120_000);
        apps.production = await bundle('kept-focus-page.tsx');
        apps.strict = await bundle('kept-focus-page.tsx', { development: true });
    });

    /** Counts each focusin listener an attach adds to the results, so a new attach shows. */
    const COUNT_WATCHES = `<script>
window.watches = 0;
const listen = EventTarget.prototype.addEventListener;
EventTarget.prototype.addEventListener = function (type, listener, options) {
    if (type === 'focusin' && this.id === 'results') window.watches += 1;
    return listen.call(this, type, listener, options);
};
</script>`;

    const openApp = async (page: Page, mode: keyof typeof apps = 'production') => {
        await servePage(page, {
            title: 'Kept focus',
            body: '<div id="root"></div>',
            head:
                COUNT_WATCHES + (mode === 'strict' ? '<script>window.strict = true</script>' : ''),
            script: apps[mode],
        });
        await expect(page.locator('#filter')).toBeVisible();
    };

    test('still gives focus to a view drawn on arrival in a transition after the landing', async ({
        page,
    }) => {
        await openApp(page);
        await page.locator('#filter').focus();
        await page.keyboard.press('Enter');
        await expect(page.locator('#loaded')).toBeFocused();
        const focused = await page.evaluate(
            () => (window as unknown as { focused: string[] }).focused
        );
        // The kept part landed first, and the view's heading took its place.
        expect(focused.slice(-2)).toEqual(['results-heading', 'loaded']);
    });

    test('reads a target changed since without attaching again', async ({ page }) => {
        await openApp(page);
        expect(await page.evaluate(() => (window as unknown as { watches: number }).watches)).toBe(
            1
        );
        await page.evaluate(() => {
            (window as unknown as { target: (id: string) => void }).target('other-heading');
        });
        await expect
            .poll(() => page.evaluate(() => document.getElementById('other-heading')?.id))
            .toBe('other-heading');
        await page.locator('#filter').focus();
        await page.evaluate(() => {
            (window as unknown as { clear: () => void }).clear();
        });
        await expect(page.locator('#other-heading')).toBeFocused();
        expect(await page.evaluate(() => (window as unknown as { watches: number }).watches)).toBe(
            1
        );
    });

    test('reads fallbacks changed since as the control goes', async ({ page }) => {
        await openApp(page);
        await page.evaluate(() => {
            const kept = window as unknown as {
                target: (id: string) => void;
                fallback: (id: string) => void;
            };
            kept.target('missing');
            kept.fallback('other-heading');
        });
        await page.locator('#filter').focus();
        await page.evaluate(() => {
            (window as unknown as { clear: () => void }).clear();
        });
        await expect(page.locator('#other-heading')).toBeFocused();
    });

    const WAYS = { production: 'in production', strict: 'under StrictMode' } as const;

    for (const mode of ['production', 'strict'] as const)
        test(`moves focus to the fallback once a part unmounts with focus inside it, ${WAYS[mode]}`, async ({
            page,
        }) => {
            await openApp(page, mode);
            await page.locator('#sheet-button').focus();
            await page.evaluate(() => {
                (window as unknown as { closeSheet: () => void }).closeSheet();
            });
            await expect(page.locator('#sheet')).toHaveCount(0);
            await expect(page.locator('#results-heading')).toBeFocused();
        });

    test("finds its own target in a widget's shadow root the part was moved into", async ({
        page,
    }) => {
        await openApp(page);
        await page.evaluate(() => {
            (window as unknown as { moveSheet: () => void }).moveSheet();
        });
        await page.evaluate(() => {
            const root = document.getElementById('sheet-host')?.shadowRoot;
            const button = root?.getElementById('sheet-button');
            button?.focus();
            button?.remove();
        });
        await expect
            .poll(() =>
                page.evaluate(
                    () => document.getElementById('sheet-host')?.shadowRoot?.activeElement?.id
                )
            )
            .toBe('sheet-title');
    });

    test('finds its own target in the shadow root a part was moved into once the part goes', async ({
        page,
    }) => {
        await openApp(page);
        await page.evaluate(() => {
            (window as unknown as { sheetTarget: (id: string) => void }).sheetTarget(
                'results-heading'
            );
        });
        await page.evaluate(() => {
            (window as unknown as { moveSheet: () => void }).moveSheet();
        });
        await page.evaluate(() => {
            const root = document.getElementById('sheet-host')?.shadowRoot;
            root?.getElementById('sheet-button')?.focus();
            root?.getElementById('sheet')?.remove();
        });
        await expect
            .poll(() =>
                page.evaluate(
                    () => document.getElementById('sheet-host')?.shadowRoot?.activeElement?.id
                )
            )
            .toBe('results-heading');
        // The widget's own heading, never the page's that shares its id.
        await expect(page.locator('main > #results-heading')).not.toBeFocused();
    });

    test("goes on to an outer part's fallback once it unmounts with focus in an inner part", async ({
        page,
    }) => {
        await openApp(page);
        await page.evaluate(() => {
            (window as unknown as { openNested: () => void }).openNested();
        });
        await page.locator('#nested-button').focus();
        await page.evaluate(() => {
            (window as unknown as { closeNested: () => void }).closeNested();
        });
        await expect(page.locator('#nested-outer')).toHaveCount(0);
        await expect(page.locator('#other-heading')).toBeFocused();
    });

    test('still gives focus to a view drawn on arrival after a part that unmounted lands', async ({
        page,
    }) => {
        await openApp(page);
        await page.locator('#sheet-button').focus();
        await page.keyboard.press('Enter');
        await expect(page.locator('#loaded')).toBeFocused();
        const focused = await page.evaluate(
            () => (window as unknown as { focused: string[] }).focused
        );
        // The part that unmounted landed on its fallback first, and the view's heading took its
        // place.
        expect(focused.slice(-2)).toEqual(['results-heading', 'loaded']);
    });

    for (const mode of ['production', 'strict'] as const)
        test(`keeps a control React focused before the part's ref attached, ${WAYS[mode]}`, async ({
            page,
        }) => {
            await openApp(page, mode);
            await page.evaluate(() => {
                (window as unknown as { openDrawer: () => void }).openDrawer();
            });
            await expect(page.locator('#apply')).toBeFocused();
            await page.evaluate(() => {
                (window as unknown as { apply: () => void }).apply();
            });
            await expect(page.locator('#other-heading')).toBeFocused();
        });
});
