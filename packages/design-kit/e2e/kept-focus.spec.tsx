import { expect, type Page, test } from '@playwright/test';

import { bundle } from './bundle.js';
import { servePage } from './page.js';

/*
 * Focus moved by `keepFocus`, `useKeptFocus` and `moveFocusOut` once a change takes away the
 * control that had it inside a part, in Chromium, WebKit and Firefox: a removal lands on the
 * target, then a fallback, then the main content in the part's own root and never the host page's,
 * a control made hidden, inert or disabled lands too, a keyed reorder moves nothing, focus the
 * visitor moved out of the part first or during the wait stays, a page's own `moveFocus` for the
 * same change wins, a request asked within a second takes the place it landed on while a key press
 * or a second ends that, the innermost of nested parts keeps the control, an open and a closed
 * shadow root find their own heading, a fallback behind a modal dialog is passed over, and a page
 * gone out of sight before the landing, a signal aborted before it and the whole part removed move
 * nothing. `moveFocusOut` called with focus inside a part the page then removes lands on the
 * target, then a fallback, then the main content, called with focus elsewhere moves nothing, called
 * an await or a frame before the removal still lands, follows focus into an open shadow root inside
 * the part, finds a widget's own place and never the host page's that shares its id, leaves the
 * place it landed on to a page's request asked before it lands, is called off by the function it
 * returns, drops a request where the page went out of sight after the call, lands on a target drawn
 * afresh under the same id and on what a function target gives once the change draws it, lands on
 * the app frame's body around a widget's shadow root with no main, moves nothing where the page
 * calls the close off with focus still inside, and gives the outer part's place where nested parts,
 * or a part slotted into another, leave together, while an inner part leaving alone lands. In
 * WebKit, a click that leaves a button without focus moves nothing. With React, a `useArrivalFocus`
 * view drawn in a transition after the landing still takes focus, and the hook reads a target
 * changed since without attaching again. A part that unmounts with focus inside goes to its
 * fallback, in production and under `StrictMode`, one in a widget's shadow root finds the widget's
 * own target, a view drawn on arrival after it lands or in the transition it unmounts in takes
 * focus, a `StrictMode` remount with focus inside moves nothing, with one part or two on one ref, a
 * part drawn afresh under a key its own button changes lands, and a render that changes the target
 * as it takes the part away lands on the new target.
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

const SCRIPT = `import { keepFocus, moveFocus, moveFocusOut } from './controls.js';
window.keepFocus = keepFocus;
window.moveFocus = moveFocus;
window.moveFocusOut = moveFocusOut;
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
    moveFocusOut: (
        part: Element,
        target: Target,
        options?: { fallbacks?: readonly Target[]; preventScroll?: boolean | 'fallbacks' }
    ) => () => void;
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
});

test.describe('moving focus out of a part about to go', () => {
    test('moves focus to the target once the part is removed with focus inside', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { moveFocusOut, $ } = window as unknown as Kept;
            $('#blue').focus();
            moveFocusOut($('#filters'), 'results-heading');
            $('#filters').remove();
        });
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    test('moves focus to a fallback, then the main content, where the target takes none', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { moveFocusOut, $ } = window as unknown as Kept;
            $('#blue').focus();
            moveFocusOut($('#filters'), 'missing', { fallbacks: ['outside'] });
            $('#filters').remove();
        });
        await expect(page.locator('#outside')).toBeFocused();
        await page.evaluate(() => {
            const { moveFocusOut, $ } = window as unknown as Kept;
            $('#outside').insertAdjacentHTML(
                'afterend',
                '<div id="more"><button type="button" id="more-button">More</button></div>'
            );
            $('#more-button').focus();
            moveFocusOut($('#more'), 'missing', { fallbacks: ['gone'] });
            $('#more').remove();
        });
        await expect(page.locator('#main')).toBeFocused();
    });

    test('moves nothing where focus is outside the part', async ({ page }) => {
        await open(page);
        await page.evaluate(() => {
            const { moveFocusOut, $ } = window as unknown as Kept;
            $('#outside').focus();
            moveFocusOut($('#filters'), 'results-heading');
            $('#filters').remove();
        });
        await pastLanding(page);
        await expect(page.locator('#outside')).toBeFocused();
    });

    for (const wait of ['an await', 'a frame'] as const)
        test(`moves focus to the target where it is called ${wait} before the part is removed`, async ({
            page,
        }) => {
            await open(page);
            await page.evaluate(async (by) => {
                const { moveFocusOut, $ } = window as unknown as Kept;
                $('#blue').focus();
                moveFocusOut($('#filters'), 'results-heading');
                await (by === 'a frame'
                    ? new Promise((resolve) => requestAnimationFrame(resolve))
                    : Promise.resolve());
                $('#filters').remove();
            }, wait);
            await expect(page.locator('#results-heading')).toBeFocused();
        });

    test('moves focus out of a part whose control sits in an open shadow root inside it', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { moveFocusOut, $ } = window as unknown as Kept;
            const root = $('#inner').attachShadow({ mode: 'open' });
            root.innerHTML = '<button type="button" id="deep">Deep</button>';
            root.querySelector<HTMLElement>('#deep')?.focus();
            moveFocusOut($('#filters'), 'results-heading');
            $('#filters').remove();
        });
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    test("finds the widget's own place in its shadow root, not the host page's that shares its id", async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const kept = window as unknown as Kept;
            const root = kept.$('#host').attachShadow({ mode: 'open' });
            root.innerHTML =
                '<h2 id="widget-heading" tabindex="-1">Results</h2>' +
                '<div id="part"><button type="button" id="inside">Inside</button></div>';
            kept.root = root;
            const part = root.querySelector('#part') as Element;
            root.querySelector<HTMLElement>('#inside')?.focus();
            kept.moveFocusOut(part, 'widget-heading');
            part.remove();
        });
        await expect.poll(() => focusedId(page)).toBe('widget-heading');
        await expect(page.locator('main > #widget-heading')).not.toBeFocused();
    });

    test("leaves the place it landed on to the page's own request asked before it lands", async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { moveFocus, moveFocusOut, $ } = window as unknown as Kept;
            $('#blue').focus();
            const from = $('#blue');
            moveFocusOut($('#filters'), 'results-heading');
            $('#filters').remove();
            // Asked once the helper has asked its own request, a task after the second frame, and
            // before that request lands in the frame after.
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    setTimeout(() => {
                        moveFocus('outside', { from });
                    });
                });
            });
        });
        await expect(page.locator('#outside')).toBeFocused();
    });

    test('drops the request where the page went out of sight after the call', async ({ page }) => {
        await open(page);
        await page.evaluate(() => {
            const { moveFocusOut, outOfSight, inSight, $ } = window as unknown as Kept;
            $('#blue').focus();
            moveFocusOut($('#filters'), 'results-heading');
            outOfSight(true);
            outOfSight(false);
            inSight();
            $('#filters').remove();
        });
        await pastLanding(page);
        await pastLanding(page);
        expect(await focusedId(page)).toBe('body');
    });

    for (const order of ['outer first', 'inner first'] as const)
        test(`gives the outer part's place where nested parts leave together, ${order}`, async ({
            page,
        }) => {
            await open(page);
            await page.evaluate((first) => {
                const { moveFocusOut, $ } = window as unknown as Kept;
                $('#blue').focus();
                const outer = () => moveFocusOut($('#filters'), 'results-heading');
                const inner = () => moveFocusOut($('#inner'), 'outside');
                if (first === 'outer first') {
                    outer();
                    inner();
                } else {
                    inner();
                    outer();
                }
                $('#filters').remove();
            }, order);
            await expect(page.locator('#results-heading')).toBeFocused();
            await pastLanding(page);
            await pastLanding(page);
            await expect(page.locator('#results-heading')).toBeFocused();
        });

    test("moves focus to the inner part's place where it leaves alone", async ({ page }) => {
        await open(page);
        await page.evaluate(() => {
            const { moveFocusOut, $ } = window as unknown as Kept;
            $('#blue').focus();
            moveFocusOut($('#inner'), 'outside');
            $('#inner').remove();
        });
        await expect(page.locator('#outside')).toBeFocused();
    });

    test('lands on a target the same change draws afresh under the same id', async ({ page }) => {
        await open(page);
        await page.evaluate(() => {
            const { moveFocusOut, $ } = window as unknown as Kept;
            $('#blue').focus();
            moveFocusOut($('#filters'), 'outside');
            const fresh = document.createElement('button');
            fresh.type = 'button';
            fresh.id = 'outside';
            fresh.className = 'fresh';
            fresh.textContent = 'Outside';
            $('#outside').replaceWith(fresh);
            $('#filters').remove();
        });
        await expect(page.locator('#outside.fresh')).toBeFocused();
    });

    test('lands on what a function target gives once the change has drawn it', async ({ page }) => {
        await open(page);
        await page.evaluate(() => {
            const { moveFocusOut, $ } = window as unknown as Kept;
            $('#blue').focus();
            moveFocusOut($('#filters'), () => document.getElementById('late'));
            $('#filters').remove();
            $('#outside').insertAdjacentHTML(
                'afterend',
                '<button type="button" id="late">Late</button>'
            );
        });
        await expect(page.locator('#late')).toBeFocused();
    });

    test("lands on the app frame's body around a widget's shadow root with no main of its own", async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const kept = window as unknown as Kept;
            kept.$('#outside').insertAdjacentHTML(
                'afterend',
                '<div class="dk-app"><div class="dk-app-body" id="app-body" tabindex="-1">' +
                    '<div id="app-host"></div></div></div>'
            );
            const root = kept.$('#app-host').attachShadow({ mode: 'open' });
            root.innerHTML =
                '<div id="part"><button type="button" id="inside">Inside</button></div>';
            const part = root.querySelector('#part') as Element;
            root.querySelector<HTMLElement>('#inside')?.focus();
            kept.moveFocusOut(part, 'missing');
            part.remove();
        });
        await expect(page.locator('#app-body')).toBeFocused();
    });

    test('moves nothing where the page calls the close off with focus still inside the part', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { moveFocusOut, $ } = window as unknown as Kept;
            $('#blue').focus();
            moveFocusOut($('#filters'), 'results-heading');
        });
        await pastLanding(page);
        await pastLanding(page);
        await expect(page.locator('#blue')).toBeFocused();
    });

    test("gives the outer part's place where a part slotted into another leaves with it", async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { moveFocusOut, $ } = window as unknown as Kept;
            $('#outside').insertAdjacentHTML(
                'afterend',
                '<div id="slot-host"><div id="slotted"><button type="button" id="slotted-button">' +
                    'Slotted</button></div></div>'
            );
            const root = $('#slot-host').attachShadow({ mode: 'open' });
            root.innerHTML = '<div id="outer-part"><slot></slot></div>';
            $('#slotted-button').focus();
            moveFocusOut(root.querySelector('#outer-part') as Element, 'results-heading');
            moveFocusOut($('#slotted'), 'page-heading');
            $('#slot-host').remove();
        });
        await expect(page.locator('#results-heading')).toBeFocused();
        await pastLanding(page);
        await pastLanding(page);
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    test('calls the request off through the function it returns', async ({ page }) => {
        await open(page);
        await page.evaluate(() => {
            const { moveFocusOut, $ } = window as unknown as Kept;
            $('#blue').focus();
            const stop = moveFocusOut($('#filters'), 'results-heading');
            $('#filters').remove();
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

    test('moves focus to the target as a part drawn under a key its own button changes goes', async ({
        page,
    }) => {
        await openApp(page);
        await page.locator('#next-0').focus();
        await page.keyboard.press('Enter');
        await expect(page.locator('#view-1')).toBeAttached();
        await expect(page.locator('#views-heading')).toBeFocused();
    });

    test('moves focus to the target a render gives as the same render takes the part away', async ({
        page,
    }) => {
        await openApp(page);
        await page.locator('#retarget-button').focus();
        await page.keyboard.press('Enter');
        await expect(page.locator('#other-heading')).toBeFocused();
    });

    test('moves nothing as StrictMode lets two parts on one ref go and takes them back', async ({
        page,
    }) => {
        await openApp(page, 'strict');
        await page.evaluate(() => {
            (window as unknown as { openPair: () => void }).openPair();
        });
        await expect(page.locator('#pair-apply')).toBeFocused();
        await pastLanding(page);
        await pastLanding(page);
        await expect(page.locator('#pair-apply')).toBeFocused();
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
