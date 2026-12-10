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
 * before the landing, a signal aborted before it and the whole part removed move nothing. In
 * WebKit, a click that leaves a button without focus moves nothing. With React, a `useArrivalFocus`
 * view drawn in a transition after the landing still takes focus, and the hook reads a target
 * changed since without attaching again.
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
            keepFocus($('#drawer-part'), 'missing', {
                fallbacks: ['results-heading', 'drawer-title'],
            });
            ($('#drawer') as HTMLDialogElement).showModal();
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

test.describe('a part React keeps focus in', () => {
    let app = '';

    test.beforeAll(async () => {
        test.setTimeout(120_000);
        app = await bundle('kept-focus-page.tsx');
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

    const openApp = async (page: Page) => {
        await servePage(page, {
            title: 'Kept focus',
            body: '<div id="root"></div>',
            head: COUNT_WATCHES,
            script: app,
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
});
