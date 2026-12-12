import { expect, type Page, test } from '@playwright/test';

import { bundle } from './bundle.js';
import { servePage } from './page.js';

/*
 * Focus moved by `keepFocus` and `useKeptFocus` once a later change takes away the control that had
 * it inside a watched part, in Chromium, WebKit and Firefox: a removal lands on the target, then a
 * fallback, then the main content in the part's own root and never the host page's, a control made
 * hidden, inert or disabled lands too, a keyed reorder moves nothing, focus the visitor moved out of
 * the part first or during the wait stays, a page's own `moveFocus` for the same change wins, a
 * request asked within a second takes the place it landed on while a key press or a second ends
 * that, the innermost of nested parts keeps the control, an open and a closed shadow root find
 * their own heading, a fallback behind a modal dialog is passed over, and a page gone out of sight
 * before the landing, a signal aborted before it and the whole part removed move nothing. A part
 * whose watch is let go, by its signal or its function, and then removed, alone or with an element
 * around it, goes to its fallback, one in a widget's shadow root to the widget's own place, while
 * focus elsewhere stays, a widget's host gone long before its watch is let go moves nothing, and
 * the function called after an abort took the watch down still lands, a landing a removed control
 * started is called off as the part goes with its watch in the next frame, nested watches let go
 * inner first try the inner part's places alone, a part hidden in the task its watch is let go
 * lands, and a closed root's landed place stands in for the widget's next request. In WebKit, a
 * click that leaves a button without focus moves nothing. With React, a `useArrivalFocus` view
 * drawn in a transition after the landing still takes focus, and the hook reads a target changed
 * since without attaching again. A part that unmounts with focus inside goes to its fallback, in
 * production and under `StrictMode`, one in a widget's shadow root finds the widget's own target, a
 * view drawn on arrival after it lands or in the transition it unmounts in takes focus, and a
 * `StrictMode` remount with focus inside moves nothing.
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

    test('moves nothing where a keyed reorder moves the focused control', async ({ page }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'filters-heading');
            $('#blue').focus();
            $('#filters').append($('#blue'));
        });
        await pastLanding(page);
        expect(await focusedId(page)).toBe('body');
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

    test('moves nothing where the page takes the part away in the next frame', async ({ page }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'results-heading');
            $('#blue').focus();
            $('#blue').remove();
            requestAnimationFrame(() => {
                $('#filters').remove();
            });
        });
        await pastLanding(page);
        expect(await focusedId(page)).toBe('body');
    });

    test('moves nothing where the whole part is removed', async ({ page }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'results-heading');
            $('#blue').focus();
            $('#filters').remove();
        });
        await pastLanding(page);
        expect(await focusedId(page)).toBe('body');
    });

    for (const by of ['signal', 'function'] as const)
        test(`moves focus to a fallback outside the part once its watch is let go by its ${by} and the whole part removed`, async ({
            page,
        }) => {
            await open(page);
            await page.evaluate((letGoBy) => {
                const { keepFocus, $ } = window as unknown as Kept;
                const controller = new AbortController();
                const stop = keepFocus($('#filters'), 'filters-heading', {
                    fallbacks: ['results-heading'],
                    signal: controller.signal,
                });
                $('#blue').focus();
                if (letGoBy === 'signal') controller.abort();
                else stop();
                $('#filters').remove();
            }, by);
            await expect(page.locator('#results-heading')).toBeFocused();
        });

    test('moves focus to a fallback outside the part once its watch is let go and an element around it removed', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            const controller = new AbortController();
            keepFocus($('#inner'), 'filters-heading', {
                fallbacks: ['results-heading'],
                signal: controller.signal,
            });
            $('#blue').focus();
            controller.abort();
            $('#filters').remove();
        });
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    test("finds a fallback in a widget's own root once its watch is let go and its part removed from it", async ({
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
            const stop = kept.keepFocus(part, 'part-heading', { fallbacks: ['results-heading'] });
            root.querySelector<HTMLElement>('#inside')?.focus();
            stop();
            part.remove();
        });
        await expect.poll(() => focusedId(page)).toBe('results-heading');
        // The widget's own heading, not the page's that shares its id.
        await expect(page.locator('main > #results-heading')).not.toBeFocused();
    });

    test('leaves focus where it is when the watch is let go and the whole part removed with focus elsewhere', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            const stop = keepFocus($('#filters'), 'filters-heading', {
                fallbacks: ['results-heading'],
            });
            $('#blue').focus();
            $('#outside').focus();
            stop();
            $('#filters').remove();
        });
        await pastLanding(page);
        await expect(page.locator('#outside')).toBeFocused();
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

    test("lands where the page calls the watch's function once its abort took it down, then removes the part", async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            const controller = new AbortController();
            const stop = keepFocus($('#filters'), 'filters-heading', {
                fallbacks: ['results-heading'],
                signal: controller.signal,
            });
            $('#blue').focus();
            controller.abort();
            // Past the microtask the abort takes the watch down in, so the call comes after it.
            queueMicrotask(() => {
                stop();
                $('#filters').remove();
            });
        });
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    test('lands where the page hides the part in the task it lets the watch go', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            const controller = new AbortController();
            keepFocus($('#filters'), 'missing', {
                fallbacks: ['results-heading'],
                signal: controller.signal,
            });
            $('#blue').focus();
            controller.abort();
            $('#filters').style.display = 'none';
        });
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    test('lands where the page makes the part invisible in the task it lets the watch go', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            const controller = new AbortController();
            keepFocus($('#filters'), 'missing', {
                fallbacks: ['results-heading'],
                signal: controller.signal,
            });
            $('#blue').focus();
            controller.abort();
            $('#filters').style.visibility = 'hidden';
        });
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    test('lands where the page aborts the signal, removes the part and then calls the function', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            const controller = new AbortController();
            const stop = keepFocus($('#filters'), 'filters-heading', {
                fallbacks: ['results-heading'],
                signal: controller.signal,
            });
            $('#blue').focus();
            controller.abort();
            $('#filters').remove();
            stop();
        });
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    test('moves nothing where the page removes the part and only then lets its watch go', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            const stop = keepFocus($('#filters'), 'filters-heading', {
                fallbacks: ['results-heading'],
            });
            $('#blue').focus();
            $('#filters').remove();
            stop();
        });
        await pastLanding(page);
        expect(await focusedId(page)).toBe('body');
    });

    test("tries only the inner part's places where nested watches are let go inner first", async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            const stopOuter = keepFocus($('#filters'), 'results-heading');
            const stopInner = keepFocus($('#inner'), 'missing', { fallbacks: ['outside'] });
            $('#blue').focus();
            stopInner();
            stopOuter();
            $('#filters').remove();
        });
        await expect(page.locator('#outside')).toBeFocused();
        await pastLanding(page);
        await expect(page.locator('#outside')).toBeFocused();
    });

    test('calls off a landing a removed control asked once the part goes with its watch', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            const controller = new AbortController();
            keepFocus($('#filters'), 'missing', {
                fallbacks: ['results-heading'],
                signal: controller.signal,
            });
            $('#blue').focus();
            $('#blue').remove();
            requestAnimationFrame(() => {
                controller.abort();
                $('#filters').remove();
            });
        });
        await pastLanding(page);
        expect(await focusedId(page)).toBe('body');
    });

    test("hands the place it landed on in a closed shadow root to the widget's next request", async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const kept = window as unknown as Kept & { later?: () => void };
            const root = kept.$('#host').attachShadow({ mode: 'closed' });
            root.innerHTML =
                '<h2 id="widget-heading" tabindex="-1">Results</h2><p id="note">Mugs</p>' +
                '<button type="button" id="later">Later</button>' +
                '<div id="part"><button type="button" id="inside">Inside</button></div>';
            kept.root = root;
            const part = root.querySelector('#part') as Element;
            const stop = kept.keepFocus(part, 'widget-heading');
            root.querySelector<HTMLElement>('#inside')?.focus();
            stop();
            part.remove();
            kept.later = () => {
                kept.moveFocus(root.querySelector('#later'), {
                    from: root.querySelector('#note'),
                });
            };
        });
        await expect.poll(() => focusedId(page)).toBe('widget-heading');
        // Within the stand-in, a request from inside the widget still takes the place it landed on.
        await page.evaluate(() => {
            (window as unknown as { later: () => void }).later();
        });
        await expect.poll(() => focusedId(page)).toBe('later');
    });
});

test.describe('a part React keeps focus in', () => {
    const apps = { production: '', strict: '' };

    test.beforeAll(async () => {
        test.setTimeout(120_000);
        apps.production = await bundle('kept-focus-page.tsx');
        apps.strict = await bundle('kept-focus-page.tsx', { development: true });
    });

    /** Counts each time an observer starts watching the results, so a new attach shows. */
    const COUNT_WATCHES = `<script>
window.watches = 0;
const observe = MutationObserver.prototype.observe;
MutationObserver.prototype.observe = function (target, options) {
    if (target.id === 'results') window.watches += 1;
    return observe.call(this, target, options);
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
            await expect(page.locator('main > #results-heading')).toBeFocused();
        });

    test("finds its own target in a widget's shadow root once a part there unmounts", async ({
        page,
    }) => {
        await openApp(page);
        await page.evaluate(() => {
            document
                .getElementById('widget-host')
                ?.shadowRoot?.getElementById('widget-button')
                ?.focus();
            (window as unknown as { closeWidget: () => void }).closeWidget();
        });
        await expect
            .poll(() =>
                page.evaluate(
                    () => document.getElementById('widget-host')?.shadowRoot?.activeElement?.id
                )
            )
            .toBe('results-heading');
        // The widget's own heading, never the page's that shares its id.
        await expect(page.locator('main > #results-heading')).not.toBeFocused();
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

    test('gives focus to a view drawn on arrival in the transition a part unmounts in', async ({
        page,
    }) => {
        await openApp(page);
        await page.locator('#sheet-show').focus();
        await page.keyboard.press('Enter');
        await expect(page.locator('#loaded')).toBeFocused();
        await pastLanding(page);
        await expect(page.locator('#loaded')).toBeFocused();
        const focused = await page.evaluate(
            () => (window as unknown as { focused: string[] }).focused
        );
        expect(focused).not.toContain('results-heading');
    });

    test('moves nothing as StrictMode lets a part go with focus inside and takes it back', async ({
        page,
    }) => {
        await openApp(page, 'strict');
        await page.evaluate(() => {
            (window as unknown as { openDrawer: () => void }).openDrawer();
        });
        await expect(page.locator('#apply')).toBeFocused();
        await pastLanding(page);
        await expect(page.locator('#apply')).toBeFocused();
        const focused = await page.evaluate(
            () => (window as unknown as { focused: string[] }).focused
        );
        expect(focused.at(-1)).toBe('apply');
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
