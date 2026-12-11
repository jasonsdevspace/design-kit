import { expect, type Page, test } from '@playwright/test';

import { bundle } from './bundle.js';
import { servePage } from './page.js';

/*
 * Focus moved by `keepFocus` and `useKeptFocus` once a later change takes away the control that had
 * it inside a watched part, in Chromium, WebKit and Firefox: a removal lands on the target, then a
 * fallback, then the main content in the part's own root and never the host page's, a control made
 * hidden, inert or disabled lands too, a keyed reorder moves nothing, focus the visitor moved out
 * of the part first or during the wait stays, a page's own `moveFocus` for the same change wins, a
 * request asked within a second takes the place it landed on while a key press or a second ends
 * that, the innermost of nested parts keeps the control, an open and a closed shadow root find
 * their own heading, a part moved into one after the watch among them, a fallback behind a modal
 * dialog is passed over, and a page gone out of sight before the landing and a signal aborted
 * before it move nothing, as does a change after the page aborts the watch, and a widget whose host
 * went with focus inside when its watch is let go later, an answer draws inside its part or the
 * part is emptied and let go. A part removed whole with focus inside it, alone or with an ancestor,
 * in the frame after a control in it went, or from a shadow root, goes on to the first place
 * outside it in its own root, and one inside an outer watched part goes on to the outer part's
 * places, unless that watch was taken down before the part went, and one removed by itself does
 * too, a part removed from an app frame's body or a widget's main content lands there, never to
 * those of a watched part on a widget's host page, while focus elsewhere, the page's own request
 * and the watch called off as the part goes are kept. In WebKit, a click that leaves a button
 * without focus moves nothing. With React, a `useArrivalFocus` view drawn in a transition after the
 * landing still takes focus, a part that unmounts with focus inside it goes on to its fallback, the
 * hook finds its target in a shadow root its part was moved into, and it reads a target changed
 * since without attaching again.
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
