import { expect, type Page, type PlaywrightWorkerArgs, test } from '@playwright/test';

import { bundle } from './bundle.js';
import type { Unmount } from './kept-unmount-page.js';
import {
    follow,
    followedIn,
    following,
    frames,
    mark,
    movedOnce,
    pastLanding,
    servePage,
} from './page.js';

/*
 * Focus moved by `keepFocus` and `useKeptFocus` once a later change takes away the control that had
 * it inside a watched part, in Chromium, WebKit and Firefox: a removal lands on the target, then a
 * fallback, then the main content in the part's own root and never the host page's, a control made
 * hidden, inert or disabled lands too, a keyed reorder moves nothing, focus the visitor moved out of
 * the part first or during the wait stays, a page's own `moveFocus` for the same change wins, a
 * request asked within a second takes the place it landed on while a key press or a second ends
 * that, the innermost of nested parts keeps the control, an open and a closed shadow root find
 * their own heading, a fallback behind a modal dialog is passed over, a page gone out of sight
 * before the landing and a signal aborted before it move nothing, a part the page takes away with
 * focus inside, or an element around it, lands from places read while it was on the page, and a
 * walk up the page past a form whose controls are named for what it climbs by returns. In WebKit,
 * a click that leaves a button without focus moves nothing. With React, a `useArrivalFocus` view
 * drawn in a transition after the landing still takes focus, and the hook reads a target changed
 * since without attaching again.
 *
 * A browser run headless cannot be sent out of sight, so the test that needs it sets what
 * `document.hidden` and `document.visibilityState` read and sends the event itself, as the focus
 * spec does. Playwright keeps a page's window focused in WebKit, Firefox and Chromium's headless
 * shell, so the tests of a window losing focus send its `focusout` themselves, and tests in
 * Chromium's own build blur a real window.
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
    held?: Record<string, { readonly stop: () => void; readonly abort: () => void }>;
    /** What stops the watch `watchNested` kept of the part named by its id. */
    heldOf?: (id: string) => { readonly stop: () => void; readonly abort: () => void };
};

const open = async (page: Page) => {
    await servePage(page, { title: 'Kept focus', body: BODY, script: SCRIPT });
    await page.waitForFunction(() => 'ready' in window);
};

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

/** Watches `#inner` with a target inside `#filters` and a fallback outside, and focuses Blue. */
const watchInner = (page: Page) =>
    page.evaluate(() => {
        const { keepFocus, $ } = window as unknown as Kept;
        keepFocus($('#inner'), 'filters-heading', { fallbacks: ['results-heading'] });
        $('#blue').focus();
    });

/**
 * Sends the `focusout` a window losing focus gives, from the focused control, read through the
 * open shadow roots it sits in, and leaves focus on it as the window does. Gives the id of what has
 * focus after, read the same way, so a test finds the control still focused.
 */
const blurWindow = (page: Page) =>
    page.evaluate(() => {
        const deepest = () => {
            let active = document.activeElement;
            while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
            return active;
        };
        deepest()?.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true }));
        return deepest()?.id;
    });

/**
 * Opens the page in Chromium's own build, run headless the new way, watches `#inner`, or the parts
 * the watch given names, with Blue focused, and blurs the window for real: focus emulation off and
 * another page brought to front, which its headless shell does not honor. Runs the steps given with
 * the page and what brings its window back, then closes the browser.
 */
const whileBlurred = async (
    playwright: PlaywrightWorkerArgs['playwright'],
    steps: (page: Page, back: () => Promise<void>) => Promise<void>,
    watch: (page: Page) => Promise<unknown> = watchInner
) => {
    const browser = await playwright.chromium.launch({ channel: 'chromium' });
    try {
        const context = await browser.newContext();
        const page = await context.newPage();
        await open(page);
        await page.evaluate(follow, {});
        await watch(page);
        const session = await context.newCDPSession(page);
        await session.send('Emulation.setFocusEmulationEnabled', { enabled: false });
        const other = await context.newPage();
        await other.bringToFront();
        await expect
            .poll(() => page.evaluate(() => document.hasFocus()), 'the window blurred')
            .toBe(false);
        expect(await focusedId(page)).toBe('blue');
        await steps(page, async () => {
            await page.bringToFront();
            await expect
                .poll(() => page.evaluate(() => document.hasFocus()), 'the window back')
                .toBe(true);
        });
    } finally {
        await browser.close();
    }
};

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

    test('returns from a walk up the page past a form whose controls are named for what it climbs by, as a control inside it goes', async ({
        page,
    }) => {
        // A walk that never ends holds the page, so the test fails at its own time rather than
        // hang.
        test.setTimeout(15_000);
        const errors: string[] = [];
        page.on('pageerror', (error) => errors.push(error.message));
        // A form gives a control named for one of its own properties in place of that property.
        const names = ['parentNode', 'parentElement', 'assignedSlot', 'shadowRoot', 'matches'];
        await servePage(page, {
            title: 'Kept focus',
            body:
                '<main><h2 id="heading" tabindex="-1">Filters</h2><section id="part"><form>' +
                names.map((name) => `<input name="${name}" aria-label="${name}">`).join('') +
                '<button type="button" id="blue">Blue</button></form></section></main>',
            script: SCRIPT,
        });
        await page.waitForFunction(() => 'ready' in window);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#part'), 'heading');
        });
        await focusThenRemove(page, '#blue');
        await expect(page.locator('#heading')).toBeFocused({ timeout: 3000 });
        expect(errors).toEqual([]);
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
        // Nor later, as the page removes the control it moved.
        await page.evaluate(() => {
            (window as unknown as Kept).$('#blue').remove();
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

    test('moves nothing where focus moves from a part inside a frame of the page’s own origin to a field in the host page and the part is removed later, a guard', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(async () => {
            const { keepFocus, $ } = window as unknown as Kept;
            $('#outside').insertAdjacentHTML('afterend', '<input id="field" aria-label="Field">');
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
            inner.querySelector<HTMLElement>('#inside')?.focus();
        });
        await expect(page.frameLocator('iframe').locator('#inside')).toBeFocused();
        await page.click('#field');
        await expect(page.locator('#field')).toBeFocused();
        await page.evaluate(() => {
            document.querySelector('iframe')?.contentDocument?.querySelector('#part')?.remove();
        });
        await pastLanding(page);
        await expect(page.locator('#field')).toBeFocused();
        expect(
            await page.evaluate(
                () => document.querySelector('iframe')?.contentDocument?.activeElement?.localName
            )
        ).toBe('body');
    });

    test("walks out to an outer part's target before the homes where the inner part's places are gone", async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'results-heading');
            keepFocus($('#inner'), 'missing', { fallbacks: ['also-missing'] });
        });
        await focusThenRemove(page, '#blue');
        await expect(page.locator('#results-heading')).toBeFocused();
        await pastLanding(page);
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    test('passes over the target of an outer part whose watch stopped before the page removed an element around the inner part', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            const controller = new AbortController();
            keepFocus($('#filters'), 'results-heading', { signal: controller.signal });
            keepFocus($('#inner'), 'missing');
            $('#blue').focus();
            controller.abort();
            $('#filters').remove();
        });
        await pastLanding(page);
        expect(await focusedId(page)).toBe('main');
    });

    test('finds a main content the page drew in place of the old one during the wait', async ({
        page,
    }) => {
        await servePage(page, {
            title: 'Kept focus',
            body:
                '<section id="part"><button type="button" id="blue">Blue</button></section>' +
                '<main id="old" tabindex="-1"><h1>Mugs</h1></main>',
            script: SCRIPT,
        });
        await page.waitForFunction(() => 'ready' in window);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#part'), 'missing');
            $('#blue').focus();
            $('#blue').remove();
            requestAnimationFrame(() => {
                $('#old').outerHTML = '<main id="new" tabindex="-1"><h1>Mugs</h1></main>';
            });
        });
        await expect(page.locator('#new')).toBeFocused();
    });

    test('moves focus to a fallback outside once the page takes the part away the next frame after its control', async ({
        page,
    }) => {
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
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    test('moves focus once to a fallback outside where the whole part is removed', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(follow, {});
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'filters-heading', { fallbacks: ['results-heading'] });
            $('#blue').focus();
        });
        await page.evaluate(mark, { name: 'removed' });
        await page.evaluate(() => {
            (window as unknown as Kept).$('#filters').remove();
        });
        await movedOnce(page, { to: 'results-heading', after: 'removed' });
    });

    test('moves focus to a fallback outside where an element around the part is removed', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#inner'), 'filters-heading', { fallbacks: ['results-heading'] });
            $('#blue').focus();
            $('#filters').remove();
        });
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    for (const mode of ['open', 'closed'] as const)
        test(`finds its own heading inside a ${mode} shadow root once the part is removed there`, async ({
            page,
        }) => {
            await open(page);
            await page.evaluate((shadow) => {
                const kept = window as unknown as Kept;
                const root = kept.$('#host').attachShadow({ mode: shadow });
                root.innerHTML =
                    '<h2 id="widget-heading" tabindex="-1">Results</h2>' +
                    '<div id="part"><button type="button" id="inside">Inside</button></div>';
                kept.root = root;
                const part = root.querySelector('#part') as Element;
                kept.keepFocus(part, 'widget-heading');
                root.querySelector<HTMLElement>('#inside')?.focus();
                part.remove();
            }, mode);
            await expect.poll(() => focusedId(page)).toBe('widget-heading');
            // The widget's own heading, not the page's that shares its id.
            await expect(page.locator('main > #widget-heading')).not.toBeFocused();
        });

    test("moves focus once to the outer part's fallback as nested parts are removed with every inner place inside both", async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(follow, {});
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'ceramic', { fallbacks: ['results-heading'] });
            keepFocus($('#inner'), 'filters-heading');
            $('#blue').focus();
        });
        await page.evaluate(mark, { name: 'removed' });
        await page.evaluate(() => {
            (window as unknown as Kept).$('#filters').remove();
        });
        await movedOnce(page, { to: 'results-heading', after: 'removed' });
    });

    for (const how of ['hidden', 'inert', 'disabled'] as const)
        test(`moves focus to a fallback outside once an element around the part is made ${how}`, async ({
            page,
        }) => {
            await open(page);
            await page.evaluate((attribute) => {
                const { keepFocus, $ } = window as unknown as Kept;
                // A fieldset the page wraps around the section, since only a fieldset disables
                // the controls inside it.
                const fieldset = document.createElement('fieldset');
                $('#filters').before(fieldset);
                fieldset.append($('#filters'));
                const around = attribute === 'disabled' ? fieldset : $('#filters');
                // A button the attribute takes too, since a disabled fieldset leaves a heading
                // inside it free to take focus.
                keepFocus($('#inner'), 'ceramic', { fallbacks: ['results-heading'] });
                $('#blue').focus();
                around.setAttribute(attribute, '');
            }, how);
            await expect(page.locator('#results-heading')).toBeFocused();
        });

    test('moves nothing where a move drops focus from the part, then or as the page removes it later, a guard', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#inner'), 'filters-heading', { fallbacks: ['results-heading'] });
            $('#blue').focus();
            $('#filters').append($('#inner'));
        });
        await pastLanding(page);
        expect(await focusedId(page)).toBe('body');
        await page.evaluate(() => {
            (window as unknown as Kept).$('#inner').remove();
        });
        await pastLanding(page);
        expect(await focusedId(page)).toBe('body');
    });

    // The move stays within one root. Moving a focused part into a shadow root with moveBefore
    // crashes Chromium's page with or without the kit on it, which looks like a browser bug, so that
    // case is left untested until Chromium fixes it.
    test("lands on the main content a part was moved into with focus kept, not the app frame's body it left, once removed a task later", async ({
        page,
        browserName,
    }) => {
        test.skip(browserName !== 'chromium', 'Only Chromium moves a node with moveBefore');
        await open(page);
        test.skip(
            !(await page.evaluate(() => 'moveBefore' in Element.prototype)),
            'This browser has no moveBefore'
        );
        const held = await page.evaluate(async () => {
            const { keepFocus, $ } = window as unknown as Kept;
            // An app frame beside the main content, whose body is the part's first home there.
            $('main').insertAdjacentHTML(
                'afterend',
                '<div class="dk-app"><div class="dk-app-body" id="app-body" tabindex="-1">' +
                    '<div id="part"><button type="button" id="inside">Inside</button></div>' +
                    '</div></div>'
            );
            const part = $('#part');
            keepFocus(part, 'missing');
            $('#inside').focus();
            $('main').moveBefore(part, null);
            // A task later, so the move is seen on its own before the removal.
            await new Promise((done) => setTimeout(done, 0));
            const kept = document.activeElement?.id === 'inside';
            part.remove();
            return kept;
        });
        expect(held, 'moveBefore kept focus on the control').toBe(true);
        await expect(page.locator('#main')).toBeFocused();
        await pastLanding(page);
        await expect(page.locator('#main')).toBeFocused();
    });

    test('lands in the shadow root a part was moved into with no focus inside, once focused and removed', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const kept = window as unknown as Kept;
            const root = kept.$('#host').attachShadow({ mode: 'open' });
            root.innerHTML = '<h2 id="widget-heading" tabindex="-1">Results</h2>';
            kept.root = root;
            const inner = kept.$('#inner');
            kept.keepFocus(inner, 'widget-heading');
            root.append(inner);
            root.querySelector<HTMLElement>('#blue')?.focus();
            inner.remove();
        });
        await expect.poll(() => focusedId(page)).toBe('widget-heading');
        await expect(page.locator('main > #widget-heading')).not.toBeFocused();
    });

    const STOPS = {
        'stopped by its function, then the part removed': 'stop first',
        'stopped by its signal, then the part removed': 'abort first',
        'the part removed, then stopped by its function in the same task': 'stop after',
        'the part removed, then stopped by its signal the next frame': 'abort later',
    } as const;

    for (const [name, how] of Object.entries(STOPS))
        test(`moves nothing for a watch ${name}, a guard`, async ({ page }) => {
            await open(page);
            await page.evaluate((way) => {
                const { keepFocus, $ } = window as unknown as Kept;
                const controller = new AbortController();
                const stop = keepFocus($('#filters'), 'filters-heading', {
                    fallbacks: ['results-heading'],
                    signal: controller.signal,
                });
                $('#blue').focus();
                if (way === 'stop first') stop();
                if (way === 'abort first') controller.abort();
                $('#filters').remove();
                if (way === 'stop after') stop();
                if (way === 'abort later')
                    requestAnimationFrame(() => {
                        controller.abort();
                    });
            }, how);
            await pastLanding(page);
            expect(await focusedId(page)).toBe('body');
        });

    for (const when of ['before', 'after'] as const)
        test(`lets a request the page asks ${when} it removes the part win, with one move, a guard`, async ({
            page,
        }) => {
            await open(page);
            await page.evaluate(follow, {});
            await page.evaluate(() => {
                const { keepFocus, $ } = window as unknown as Kept;
                keepFocus($('#filters'), 'filters-heading', { fallbacks: ['results-heading'] });
                $('#blue').focus();
            });
            await page.evaluate(mark, { name: 'removed' });
            await page.evaluate((order) => {
                const { moveFocus, $ } = window as unknown as Kept;
                if (order === 'before') moveFocus('page-heading', { from: null });
                $('#filters').remove();
                if (order === 'after') moveFocus('page-heading', { from: null });
            }, when);
            await movedOnce(page, { to: 'page-heading', after: 'removed' });
        });

    test('moves nothing where focus left the part for a control outside, which blurs as the part is removed, a guard', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'filters-heading', { fallbacks: ['results-heading'] });
            $('#blue').focus();
            $('#outside').focus();
        });
        await page.evaluate(() => {
            const { $ } = window as unknown as Kept;
            // Focus left on the body, free for a landing, as the part goes.
            $('#outside').blur();
            $('#filters').remove();
        });
        await pastLanding(page);
        expect(await focusedId(page)).toBe('body');
    });

    test('lands on its target found again where the page puts the part back before the landing', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'filters-heading', { fallbacks: ['results-heading'] });
            $('#blue').focus();
            const filters = $('#filters');
            filters.remove();
            requestAnimationFrame(() => {
                $('#results-heading').before(filters);
            });
        });
        await expect(page.locator('#filters-heading')).toBeFocused();
    });

    test("lands on the page's fallback where the page puts the part into a shadow root before the landing", async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const kept = window as unknown as Kept;
            const root = kept.$('#host').attachShadow({ mode: 'open' });
            kept.root = root;
            kept.keepFocus(kept.$('#filters'), 'filters-heading', {
                fallbacks: ['results-heading'],
            });
            kept.$('#blue').focus();
            const filters = kept.$('#filters');
            filters.remove();
            requestAnimationFrame(() => {
                root.append(filters);
            });
        });
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    /** Draws an open shadow root on a host inside the part, holding a button. */
    const nestRoot = (page: Page) =>
        page.evaluate(() => {
            const kept = window as unknown as Kept;
            kept.$('#ceramic').insertAdjacentHTML('afterend', '<div id="nested"></div>');
            const root = kept.$('#nested').attachShadow({ mode: 'open' });
            root.innerHTML = '<button type="button" id="deep">Deep</button>';
            kept.keepFocus(kept.$('#filters'), 'filters-heading');
            root.querySelector<HTMLElement>('#deep')?.focus();
        });

    test('lands on the target once a control in an open shadow root nested in the part is removed there', async ({
        page,
    }) => {
        await open(page);
        await nestRoot(page);
        await page.evaluate(() => {
            (window as unknown as Kept).$('#nested').shadowRoot?.querySelector('#deep')?.remove();
        });
        await expect(page.locator('#filters-heading')).toBeFocused();
    });

    test('moves nothing once focus left a control in an open shadow root nested in the part for a control outside, and that control was removed later, a guard', async ({
        page,
    }) => {
        await open(page);
        await nestRoot(page);
        await page.evaluate(() => {
            (window as unknown as Kept).$('#outside').focus();
        });
        await page.evaluate(() => {
            const { $ } = window as unknown as Kept;
            // Focus left on the body, free for a landing, as the control left behind goes.
            $('#outside').blur();
            $('#nested').shadowRoot?.querySelector('#deep')?.remove();
        });
        await pastLanding(page);
        expect(await focusedId(page)).toBe('body');
    });

    test('lands on the fallback where the part is removed after a window blur leaves focus on its control', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(follow, {});
        await watchInner(page);
        expect(await blurWindow(page)).toBe('blue');
        await page.evaluate(mark, { name: 'removed' });
        await page.evaluate(() => {
            (window as unknown as Kept).$('#filters').remove();
        });
        await movedOnce(page, { to: 'results-heading', after: 'removed' });
    });

    test('lands on the target where the control is removed after a window blur leaves focus on it', async ({
        page,
    }) => {
        await open(page);
        await watchInner(page);
        expect(await blurWindow(page)).toBe('blue');
        await page.evaluate(() => {
            (window as unknown as Kept).$('#blue').remove();
        });
        await expect(page.locator('#filters-heading')).toBeFocused();
    });

    test('lands on the target where a control in an open shadow root nested in the part is removed after a window blur', async ({
        page,
    }) => {
        await open(page);
        await nestRoot(page);
        expect(await blurWindow(page)).toBe('deep');
        await page.evaluate(() => {
            (window as unknown as Kept).$('#nested').shadowRoot?.querySelector('#deep')?.remove();
        });
        await expect(page.locator('#filters-heading')).toBeFocused();
    });

    test('moves nothing where focus left the part for a control outside after a window blur, which blurs as the part is removed, a guard', async ({
        page,
    }) => {
        await open(page);
        await watchInner(page);
        expect(await blurWindow(page)).toBe('blue');
        await page.evaluate(() => {
            (window as unknown as Kept).$('#outside').focus();
        });
        await page.evaluate(() => {
            const { $ } = window as unknown as Kept;
            // Focus left on the body, free for a landing, as the part goes.
            $('#outside').blur();
            $('#filters').remove();
        });
        await pastLanding(page);
        expect(await focusedId(page)).toBe('body');
    });

    test('moves nothing where a script blurs the control after a window blur and the part is removed later, a guard', async ({
        page,
    }) => {
        await open(page);
        await watchInner(page);
        expect(await blurWindow(page)).toBe('blue');
        await page.evaluate(() => {
            (window as unknown as Kept).$('#blue').blur();
        });
        await page.evaluate(() => {
            (window as unknown as Kept).$('#filters').remove();
        });
        await pastLanding(page);
        expect(await focusedId(page)).toBe('body');
    });

    for (const [name, selector] of [
        ['the control', '#blue'],
        ['an element around it', '#filters'],
    ] as const)
        test(`moves nothing on a later change once a class hides ${name} with focus inside`, async ({
            page,
        }) => {
            await open(page);
            await page.evaluate(async (hidden) => {
                const { keepFocus, $ } = window as unknown as Kept;
                document.head.insertAdjacentHTML(
                    'beforeend',
                    '<style>.gone { display: none }</style>'
                );
                keepFocus($('#inner'), 'filters-heading');
                $('#blue').focus();
                $(hidden).classList.add('gone');
                await new Promise((done) => {
                    requestAnimationFrame(() => requestAnimationFrame(done));
                });
                // A child added to the part, which is on the control's line, so the change is seen.
                $('#inner').append(document.createElement('span'));
            }, selector);
            await pastLanding(page);
            expect(await focusedId(page)).toBe('body');
        });

    test('moves nothing where a child added on the line stops drawing the control without taking it away, a guard', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(follow, {});
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            $('#inner').innerHTML =
                '<details id="details"><summary id="first">' +
                '<button type="button" id="blue">Blue</button></summary></details>';
            keepFocus($('#inner'), 'filters-heading', { fallbacks: ['results-heading'] });
            $('#blue').focus();
        });
        await page.evaluate(mark, { name: 'hidden' });
        await page.evaluate(() => {
            const { $ } = window as unknown as Kept;
            // A new first summary, so the one holding the control becomes the closed details'
            // content, which is not drawn, by a child change on the details, a node on the line.
            const summary = document.createElement('summary');
            summary.textContent = 'More';
            $('#details').prepend(summary);
        });
        await pastLanding(page);
        expect(await page.evaluate(() => (window as unknown as Kept).$('#blue').isConnected)).toBe(
            true
        );
        const record = await followedIn(page);
        const at = record.findIndex((entry) => 'mark' in entry && entry.mark === 'hidden');
        const moves = record.slice(at + 1).filter((entry) => 'focus' in entry);
        expect(moves.map((entry) => ('focus' in entry ? entry.focus : ''))).not.toContain(
            'results-heading'
        );
        expect(moves.map((entry) => ('focus' in entry ? entry.focus : ''))).not.toContain(
            'filters-heading'
        );
    });

    test('moves nothing where moveBefore takes the control out of the part, then the part and the control are removed, a guard', async ({
        page,
        browserName,
    }) => {
        test.skip(browserName !== 'chromium', 'Only Chromium moves a node with moveBefore');
        await open(page);
        test.skip(
            !(await page.evaluate(() => 'moveBefore' in Element.prototype)),
            'This browser has no moveBefore'
        );
        const held = await page.evaluate(async () => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#inner'), 'missing', { fallbacks: ['results-heading'] });
            const blue = $('#blue');
            blue.focus();
            $('main').moveBefore(blue, $('#outside').nextSibling);
            await new Promise((done) => setTimeout(done, 0));
            const kept = document.activeElement === blue;
            $('#inner').remove();
            await new Promise((done) => setTimeout(done, 0));
            blue.remove();
            return kept;
        });
        expect(held, 'moveBefore kept focus on the control').toBe(true);
        await pastLanding(page);
        expect(await focusedId(page)).toBe('body');
    });

    test('lands on the target of the watched part moveBefore takes the control into, once removed', async ({
        page,
        browserName,
    }) => {
        test.skip(browserName !== 'chromium', 'Only Chromium moves a node with moveBefore');
        await open(page);
        test.skip(
            !(await page.evaluate(() => 'moveBefore' in Element.prototype)),
            'This browser has no moveBefore'
        );
        const held = await page.evaluate(async () => {
            const { keepFocus, $ } = window as unknown as Kept;
            $('#outside').outerHTML =
                '<div id="results-part"><button type="button" id="outside">Outside</button></div>';
            keepFocus($('#inner'), 'filters-heading');
            keepFocus($('#results-part'), 'results-heading');
            const blue = $('#blue');
            blue.focus();
            $('#results-part').moveBefore(blue, null);
            await new Promise((done) => setTimeout(done, 0));
            const kept = document.activeElement === blue;
            blue.remove();
            return kept;
        });
        expect(held, 'moveBefore kept focus on the control').toBe(true);
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    /**
     * Draws a closed shadow root on a host inside `#filters`, holding a watched part with a button
     * that takes focus, and watches `#filters`, the outer part first or the inner.
     */
    const closedInside = (page: Page, first: 'outer' | 'inner') =>
        page.evaluate((order) => {
            const kept = window as unknown as Kept;
            kept.$('#ceramic').insertAdjacentHTML('afterend', '<div id="closed-host"></div>');
            const root = kept.$('#closed-host').attachShadow({ mode: 'closed' });
            root.innerHTML =
                '<div id="widget-part"><button type="button" id="deep">Deep</button></div>';
            kept.root = root;
            const outer = () => kept.keepFocus(kept.$('#filters'), 'results-heading');
            const inner = () =>
                kept.keepFocus(root.querySelector('#widget-part') as Element, 'missing', {
                    fallbacks: ['outside'],
                });
            if (order === 'outer') outer();
            inner();
            if (order === 'inner') outer();
            root.querySelector<HTMLElement>('#deep')?.focus();
        }, first);

    for (const first of ['outer', 'inner'] as const)
        test(`moves focus once from the inner part's places then the outer's as both go from a closed shadow root, the ${first} watched first`, async ({
            page,
        }) => {
            await open(page);
            await page.evaluate(follow, {});
            await closedInside(page, first);
            await page.evaluate(mark, { name: 'removed' });
            await page.evaluate(() => {
                (window as unknown as Kept).$('#filters').remove();
            });
            await movedOnce(page, { to: 'outside', after: 'removed' });
        });

    test.describe('with an inner watch the page stops', () => {
        /**
         * Watches `#filters` with the target given, the outer part or the widget watched first, as
         * `first` says, and draws a custom element after `#ceramic` whose closed shadow root holds a
         * part with no main content of its own, which the element watches with a missing target and
         * the fallbacks given from `connectedCallback`, focusing the button inside, and stops in
         * `disconnectedCallback`.
         */
        const widgetInside = (
            page: Page,
            {
                first,
                target,
                fallbacks,
            }: { first: 'outer' | 'inner'; target: string; fallbacks: string[] }
        ) =>
            page.evaluate(
                ({ order, outerTarget, innerFallbacks }) => {
                    const kept = window as unknown as Kept;
                    customElements.define(
                        'kept-widget',
                        class extends HTMLElement {
                            readonly root = this.attachShadow({ mode: 'closed' });
                            controller = new AbortController();
                            connectedCallback() {
                                this.root.innerHTML =
                                    '<div id="widget-part"><button type="button" id="deep">Deep</button></div>';
                                this.controller = new AbortController();
                                kept.keepFocus(
                                    this.root.querySelector('#widget-part') as Element,
                                    'missing',
                                    { fallbacks: innerFallbacks, signal: this.controller.signal }
                                );
                                this.root.querySelector<HTMLElement>('#deep')?.focus();
                            }
                            disconnectedCallback() {
                                this.controller.abort();
                            }
                        }
                    );
                    if (order === 'outer') kept.keepFocus(kept.$('#filters'), outerTarget);
                    kept.$('#ceramic').insertAdjacentHTML(
                        'afterend',
                        '<kept-widget></kept-widget>'
                    );
                    if (order === 'inner') kept.keepFocus(kept.$('#filters'), outerTarget);
                },
                { order: first, outerTarget: target, innerFallbacks: fallbacks }
            );

        for (const first of ['outer', 'inner'] as const)
            test(`moves focus once to the outer part's target where a custom element stops its inner watch as the page removes the part around it, the ${first} part watched first${first === 'inner' ? ', a guard' : ''}`, async ({
                page,
            }) => {
                await open(page);
                await page.evaluate(follow, {});
                await widgetInside(page, {
                    first,
                    target: 'results-heading',
                    fallbacks: ['outside'],
                });
                expect(await page.evaluate(() => document.activeElement?.localName)).toBe(
                    'kept-widget'
                );
                await page.evaluate(mark, { name: 'removed' });
                await page.evaluate(() => {
                    (window as unknown as Kept).$('#filters').remove();
                });
                await movedOnce(page, { to: 'results-heading', after: 'removed' });
            });

        test("moves nothing out to the page's main content where a custom element with no main content of its own stops its inner watch as the page removes the part around it, a guard", async ({
            page,
        }) => {
            await open(page);
            await widgetInside(page, { first: 'outer', target: 'missing', fallbacks: [] });
            await page.evaluate(() => {
                (window as unknown as Kept).$('#filters').remove();
            });
            await pastLanding(page);
            expect(await focusedId(page)).toBe('body');
        });

        /**
         * Watches each part named by its id with the target given, the outermost first, each with a
         * controller of its own, keeps on the page what stops each by its function and by its signal,
         * and focuses `#blue`.
         */
        const watchNested = (page: Page, parts: readonly (readonly [string, string])[]) =>
            page.evaluate((list) => {
                const kept = window as unknown as Kept;
                const held: NonNullable<Kept['held']> = {};
                for (const [id, target] of list) {
                    const controller = new AbortController();
                    const stop = kept.keepFocus(kept.$(`#${id}`), target, {
                        signal: controller.signal,
                    });
                    held[id] = {
                        stop,
                        abort: () => {
                            controller.abort();
                        },
                    };
                }
                kept.held = held;
                kept.heldOf = (id) => {
                    const watch = held[id];
                    if (!watch) throw new Error(`no watch of ${id} is kept`);
                    return watch;
                };
                kept.$('#blue').focus();
            }, parts);

        /** Puts a wrapper, `#middle`, around `#inner`. */
        const wrapInner = (page: Page) =>
            page.evaluate(() => {
                const { $ } = window as unknown as Kept;
                const middle = document.createElement('div');
                middle.id = 'middle';
                $('#inner').before(middle);
                middle.append($('#inner'));
            });

        const INNER_STOPS = {
            'stopped by its signal, then removed': 'abort first',
            'removed, then stopped by its signal': 'abort after',
            'removed, then stopped by its function': 'stop after',
            'stopped by its function, then removed': 'stop first',
        } as const;

        for (const gone of ['#inner', '#filters'] as const)
            for (const [name, how] of Object.entries(INNER_STOPS))
                test(`moves focus once to the outer part's target where an inner part is ${name} in one task${gone === '#filters' ? ', the outer part removed with it' : ''}`, async ({
                    page,
                }) => {
                    await open(page);
                    await page.evaluate(follow, {});
                    await watchNested(page, [
                        ['filters', 'results-heading'],
                        ['inner', 'filters-heading'],
                    ]);
                    await page.evaluate(mark, { name: 'removed' });
                    await page.evaluate(
                        ({ way, removed }) => {
                            const { $, heldOf } = window as unknown as Kept;
                            if (!heldOf) throw new Error('no watches are kept');
                            const inner = heldOf('inner');
                            if (way === 'abort first') inner.abort();
                            if (way === 'stop first') inner.stop();
                            $(removed).remove();
                            if (way === 'abort after') inner.abort();
                            if (way === 'stop after') inner.stop();
                        },
                        { way: how, removed: gone }
                    );
                    await movedOnce(page, { to: 'results-heading', after: 'removed' });
                });

        /** Calls `stop` or `abort` on the watch of each part named by its id, in order, in one task. */
        const stopIn = (page: Page, ...steps: readonly (readonly [string, 'stop' | 'abort'])[]) =>
            page.evaluate((list) => {
                const { heldOf } = window as unknown as Kept;
                if (!heldOf) throw new Error('no watches are kept');
                for (const [id, how] of list) heldOf(id)[how]();
            }, steps);

        /** Waits a task in the page, so what the last task changed is seen. */
        const aTask = (page: Page) =>
            page.evaluate(() => new Promise((done) => setTimeout(done, 0)));

        test("lands on the outer part's target once the control goes a task after the page stopped the inner watch with focus inside", async ({
            page,
        }) => {
            await open(page);
            await page.evaluate(follow, {});
            await watchNested(page, [
                ['filters', 'results-heading'],
                ['inner', 'filters-heading'],
            ]);
            await stopIn(page, ['inner', 'stop']);
            await aTask(page);
            await page.evaluate(mark, { name: 'removed' });
            await page.evaluate(() => {
                (window as unknown as Kept).$('#blue').remove();
            });
            await movedOnce(page, { to: 'results-heading', after: 'removed' });
        });

        test("lands on the outer part's target once the control goes a task after the page stopped the inner watch, after a window blur left focus on the control", async ({
            page,
        }) => {
            await open(page);
            await page.evaluate(follow, {});
            await watchNested(page, [
                ['filters', 'results-heading'],
                ['inner', 'filters-heading'],
            ]);
            expect(await blurWindow(page)).toBe('blue');
            await stopIn(page, ['inner', 'stop']);
            await aTask(page);
            await page.evaluate(mark, { name: 'removed' });
            await page.evaluate(() => {
                (window as unknown as Kept).$('#blue').remove();
            });
            await movedOnce(page, { to: 'results-heading', after: 'removed' });
        });

        test('moves nothing where the page stopped the inner watch while the window was blurred, then a script blurred the control before the window came back', async ({
            browserName,
            playwright,
        }) => {
            test.skip(browserName !== 'chromium', 'Only Chromium blurs a window under a test');
            await whileBlurred(
                playwright,
                async (page, back) => {
                    await stopIn(page, ['inner', 'stop']);
                    // Chromium fires no focusout for a blur a script gives while the window is away.
                    await page.evaluate(() => {
                        (window as unknown as Kept).$('#blue').blur();
                    });
                    await back();
                    expect(await focusedId(page)).toBe('body');
                    // A click on a blank area below the page's content leaves focus on the body.
                    await page.mouse.click(640, 700);
                    await page.evaluate(() => {
                        (window as unknown as Kept).$('#blue').remove();
                    });
                    await pastLanding(page);
                    expect(await focusedId(page)).toBe('body');
                },
                (page) =>
                    watchNested(page, [
                        ['filters', 'results-heading'],
                        ['inner', 'filters-heading'],
                    ])
            );
        });

        test('moves nothing where focus left for a control outside after the page stopped the inner watch, and that control blurs as the kept one goes, a guard', async ({
            page,
        }) => {
            await open(page);
            await watchNested(page, [
                ['filters', 'results-heading'],
                ['inner', 'filters-heading'],
            ]);
            await stopIn(page, ['inner', 'stop']);
            await page.evaluate(() => {
                (window as unknown as Kept).$('#outside').focus();
            });
            await aTask(page);
            await page.evaluate(() => {
                const { $ } = window as unknown as Kept;
                // Focus left on the body, free for a landing, as the control goes.
                $('#outside').blur();
                $('#blue').remove();
            });
            await pastLanding(page);
            expect(await focusedId(page)).toBe('body');
        });

        for (const first of ['outer', 'inner'] as const)
            test(`moves nothing where one signal stops every watch around the part before the page removes it, the ${first} watched first, a guard`, async ({
                page,
            }) => {
                await open(page);
                await page.evaluate((order) => {
                    const { keepFocus, $ } = window as unknown as Kept;
                    const controller = new AbortController();
                    const { signal } = controller;
                    const outer = () => keepFocus($('#filters'), 'results-heading', { signal });
                    if (order === 'outer') outer();
                    keepFocus($('#inner'), 'filters-heading', { signal });
                    if (order === 'inner') outer();
                    $('#blue').focus();
                    controller.abort();
                    $('#filters').remove();
                }, first);
                await pastLanding(page);
                expect(await focusedId(page)).toBe('body');
            });

        for (const first of ['outer', 'inner'] as const)
            test(`moves nothing where one signal stops every watch around the part the frame after the page removes it, the ${first} watched first, a guard`, async ({
                page,
            }) => {
                await open(page);
                await page.evaluate(
                    (order) =>
                        new Promise<void>((stopped) => {
                            const { keepFocus, $ } = window as unknown as Kept;
                            const controller = new AbortController();
                            const { signal } = controller;
                            const outer = () =>
                                keepFocus($('#filters'), 'results-heading', { signal });
                            if (order === 'outer') outer();
                            keepFocus($('#inner'), 'filters-heading', { signal });
                            if (order === 'inner') outer();
                            $('#blue').focus();
                            $('#filters').remove();
                            requestAnimationFrame(() => {
                                controller.abort();
                                stopped();
                            });
                        }),
                    first
                );
                await pastLanding(page);
                expect(await focusedId(page)).toBe('body');
            });

        test("passes over a middle watch stopped earlier and lands on the outer part's target as the inner part is stopped and removed", async ({
            page,
        }) => {
            await open(page);
            await page.evaluate(follow, {});
            await wrapInner(page);
            await watchNested(page, [
                ['filters', 'results-heading'],
                ['middle', 'filters-heading'],
                ['inner', 'missing'],
            ]);
            await stopIn(page, ['middle', 'stop']);
            await aTask(page);
            await page.evaluate(mark, { name: 'removed' });
            await page.evaluate(() => {
                const { $, heldOf } = window as unknown as Kept;
                heldOf?.('inner').abort();
                $('#inner').remove();
            });
            await movedOnce(page, { to: 'results-heading', after: 'removed' });
        });

        test("lands on the outer part's target where it is watched around the inner part in an open tree after the inner watch kept its control, then the inner part is stopped and removed", async ({
            page,
        }) => {
            await open(page);
            await page.evaluate(follow, {});
            await page.evaluate(() => {
                const kept = window as unknown as Kept;
                const controller = new AbortController();
                const stop = kept.keepFocus(kept.$('#inner'), 'missing', {
                    signal: controller.signal,
                });
                kept.held = {
                    inner: {
                        stop,
                        abort: () => {
                            controller.abort();
                        },
                    },
                };
                kept.$('#blue').focus();
                kept.keepFocus(kept.$('#filters'), 'results-heading');
            });
            await page.evaluate(mark, { name: 'removed' });
            await page.evaluate(() => {
                const { $, held } = window as unknown as Kept;
                held?.['inner']?.stop();
                $('#inner').remove();
            });
            await movedOnce(page, { to: 'results-heading', after: 'removed' });
        });

        test('moves nothing where the inner part is removed, then the inner and outer watches stopped in one task, a middle watch stopped earlier, a guard', async ({
            page,
        }) => {
            await open(page);
            await wrapInner(page);
            await watchNested(page, [
                ['filters', 'results-heading'],
                ['middle', 'filters-heading'],
                ['inner', 'missing'],
            ]);
            await stopIn(page, ['middle', 'stop']);
            await aTask(page);
            await page.evaluate(() => {
                const { $, heldOf } = window as unknown as Kept;
                if (!heldOf) throw new Error('no watches are kept');
                $('#inner').remove();
                heldOf('inner').stop();
                heldOf('filters').stop();
            });
            await pastLanding(page);
            expect(await focusedId(page)).toBe('body');
        });

        for (const [name, middleTarget, to] of [
            ['target', 'filters-heading', 'filters-heading'],
            ['missing target', 'missing', 'results-heading'],
        ] as const)
            test(`walks a running middle watch's ${name} first as the inner part is stopped and removed`, async ({
                page,
            }) => {
                await open(page);
                await page.evaluate(follow, {});
                await wrapInner(page);
                await watchNested(page, [
                    ['filters', 'results-heading'],
                    ['middle', middleTarget],
                    ['inner', 'missing'],
                ]);
                await page.evaluate(mark, { name: 'removed' });
                await page.evaluate(() => {
                    const { $, heldOf } = window as unknown as Kept;
                    heldOf?.('inner').abort();
                    $('#inner').remove();
                });
                await movedOnce(page, { to, after: 'removed' });
            });

        test('moves nothing where a class hides the control in the task that stops its watch, a guard', async ({
            page,
        }) => {
            await open(page);
            await watchNested(page, [
                ['filters', 'results-heading'],
                ['inner', 'filters-heading'],
            ]);
            await page.evaluate(() => {
                const { $, heldOf } = window as unknown as Kept;
                document.head.insertAdjacentHTML(
                    'beforeend',
                    '<style>.gone { display: none; }</style>'
                );
                $('#blue').classList.add('gone');
                heldOf?.('inner').stop();
            });
            await frames(page, 2);
            // A change on the line from the control to the page, which a watch keeping it would see.
            await page.evaluate(() => {
                (window as unknown as Kept).$('#filters').append(document.createElement('span'));
            });
            await pastLanding(page);
            expect(await focusedId(page)).toBe('body');
        });

        test('moves focus once for a newer loss in a stopped inner watch, which replaces the landing it hands on', async ({
            page,
        }) => {
            await open(page);
            await page.evaluate(follow, {});
            await page.evaluate(() => {
                const { $ } = window as unknown as Kept;
                $('#inner').append($('#ceramic'));
            });
            await watchNested(page, [
                ['filters', 'results-heading'],
                ['inner', 'missing'],
            ]);
            await page.evaluate(async () => {
                const { $ } = window as unknown as Kept;
                $('#blue').remove();
                // A task later, so the removal is seen and the inner part's landing asked.
                await new Promise((done) => setTimeout(done, 0));
                $('#ceramic').focus();
            });
            await page.evaluate(mark, { name: 'removed' });
            await page.evaluate(() => {
                const { $, heldOf } = window as unknown as Kept;
                heldOf?.('inner').abort();
                $('#ceramic').remove();
            });
            await movedOnce(page, { to: 'results-heading', after: 'removed' });
        });
    });

    test("lands on the outer part's target where a control lost in it outside the inner part follows a landing the inner part asked, a guard", async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(follow, {});
        await page.evaluate(async () => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'filters-heading');
            keepFocus($('#inner'), 'results-heading');
            $('#blue').focus();
            $('#blue').remove();
            // A task later, so the removal is seen and the inner part's landing asked.
            await new Promise((done) => setTimeout(done, 0));
            $('#ceramic').focus();
        });
        await page.evaluate(mark, { name: 'removed' });
        await page.evaluate(() => {
            (window as unknown as Kept).$('#ceramic').remove();
        });
        await movedOnce(page, { to: 'filters-heading', after: 'removed' });
    });

    test("lands on a main content drawn afresh off the control's line, once a part outside it is removed", async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(async () => {
            const { keepFocus, $ } = window as unknown as Kept;
            document.body.innerHTML =
                '<div id="part"><button type="button" id="blue">Blue</button></div>' +
                '<div id="view"><main id="old" tabindex="-1"></main></div>';
            keepFocus($('#part'), 'missing');
            $('#blue').focus();
            await new Promise((done) => setTimeout(done, 0));
            // A child of the wrapper, which is no node on the control's line.
            $('#old').outerHTML = '<main id="new" tabindex="-1"></main>';
        });
        expect(await focusedId(page)).toBe('blue');
        await page.evaluate(() => {
            (window as unknown as Kept).$('#part').remove();
        });
        await expect(page.locator('#new')).toBeFocused();
    });

    test("moves nothing out to the page's main content where a part in a shadow root with no main of its own is removed, a guard", async ({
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
            kept.keepFocus(part, 'missing');
            root.querySelector<HTMLElement>('#inside')?.focus();
            part.remove();
        });
        await pastLanding(page);
        expect(await focusedId(page)).toBe('body');
    });

    test('lands on the target once a control focused after another inside the part is removed, a guard', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'filters-heading');
            $('#ceramic').focus();
            $('#blue').focus();
            $('#blue').remove();
        });
        await expect(page.locator('#filters-heading')).toBeFocused();
    });

    test("lands on the outer part's target where a watch starts around the part with focus inside, then the part is removed", async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#inner'), 'missing');
            $('#blue').focus();
            keepFocus($('#filters'), 'results-heading');
            $('#filters').remove();
        });
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    test('lands on the target once a control moveBefore moved with focus inside the part is removed, a guard', async ({
        page,
        browserName,
    }) => {
        test.skip(browserName !== 'chromium', 'Only Chromium moves a node with moveBefore');
        await open(page);
        test.skip(
            !(await page.evaluate(() => 'moveBefore' in Element.prototype)),
            'This browser has no moveBefore'
        );
        const held = await page.evaluate(async () => {
            const { keepFocus, $ } = window as unknown as Kept;
            keepFocus($('#filters'), 'filters-heading');
            const ceramic = $('#ceramic');
            ceramic.focus();
            $('#inner').moveBefore(ceramic, null);
            await new Promise((done) => setTimeout(done, 0));
            const kept = document.activeElement === ceramic;
            ceramic.remove();
            return kept;
        });
        expect(held, 'moveBefore kept focus on the control').toBe(true);
        await expect(page.locator('#filters-heading')).toBeFocused();
    });

    test("lands on a fallback outside where a part slotted into a host's shadow root is removed from the host", async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const { keepFocus, $ } = window as unknown as Kept;
            const root = $('#host').attachShadow({ mode: 'open' });
            root.innerHTML = '<slot></slot>';
            $('#host').append($('#filters'));
            keepFocus($('#filters'), 'filters-heading', { fallbacks: ['results-heading'] });
            $('#blue').focus();
            $('#filters').remove();
        });
        await expect(page.locator('#results-heading')).toBeFocused();
    });
    test('moves nothing where an inert set outside the shadow root the control is in lets the control go, then or as the page removes the part, a guard', async ({
        page,
    }) => {
        await open(page);
        await page.evaluate(() => {
            const kept = window as unknown as Kept;
            const root = kept.$('#host').attachShadow({ mode: 'open' });
            root.innerHTML =
                '<div id="part"><button type="button" id="inside">Inside</button></div>';
            kept.root = root;
            kept.keepFocus(root.querySelector('#part') as Element, 'missing', {
                fallbacks: ['outside'],
            });
            root.querySelector<HTMLElement>('#inside')?.focus();
            kept.$('#host').inert = true;
        });
        await pastLanding(page);
        expect(await focusedId(page)).toBe('body');
        await page.evaluate(() => {
            (window as unknown as Kept).root?.querySelector('#part')?.remove();
        });
        await pastLanding(page);
        expect(await focusedId(page)).toBe('body');
    });

    test('moves nothing where the page removes a frame with focus in a part inside it, a guard', async ({
        page,
    }) => {
        const errors: Error[] = [];
        page.on('pageerror', (error) => errors.push(error));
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
            inner.querySelector<HTMLElement>('#inside')?.focus();
            frame.remove();
        });
        await pastLanding(page);
        expect(await focusedId(page)).toBe('body');
        expect(errors).toEqual([]);
    });

    test('lands on the fallback where the part is removed while the window is blurred', async ({
        browserName,
        playwright,
    }) => {
        test.skip(browserName !== 'chromium', 'Only Chromium blurs a window under a test');
        await whileBlurred(playwright, async (page, back) => {
            await page.evaluate(mark, { name: 'removed' });
            await page.evaluate(() => {
                (window as unknown as Kept).$('#filters').remove();
            });
            await pastLanding(page);
            expect(await focusedId(page)).toBe('results-heading');
            await back();
            await expect(page.locator('#results-heading')).toBeFocused();
            await movedOnce(page, { to: 'results-heading', after: 'removed' });
        });
    });

    for (const [how, moved, still] of [
        ['moves focus to a control outside', '#outside', 'outside'],
        ['blurs the control', '#blue', 'body'],
    ] as const)
        test(`moves nothing where a script ${how} while the window is blurred, and the part is removed after the window comes back and a click on a blank area`, async ({
            browserName,
            playwright,
        }) => {
            test.skip(browserName !== 'chromium', 'Only Chromium blurs a window under a test');
            await whileBlurred(playwright, async (page, back) => {
                // Chromium fires no focusout for a move a script makes while the window is away.
                await page.evaluate(
                    ([selector, outside]) => {
                        const element = (window as unknown as Kept).$(selector);
                        if (outside) element.focus();
                        else element.blur();
                    },
                    [moved, still !== 'body'] as const
                );
                await back();
                expect(await focusedId(page)).toBe(still);
                // A click on a blank area below the page's content leaves focus on the body.
                await page.mouse.click(640, 700);
                expect(await focusedId(page)).toBe('body');
                await page.evaluate(() => {
                    (window as unknown as Kept).$('#filters').remove();
                });
                await pastLanding(page);
                expect(await focusedId(page)).toBe('body');
            });
        });
});

test.describe('a part React keeps focus in', () => {
    const apps = { production: '', strict: '' };

    test.beforeAll(async () => {
        test.setTimeout(120_000);
        apps.production = following() + (await bundle('kept-focus-page.tsx'));
        apps.strict = following() + (await bundle('kept-focus-page.tsx', { development: true }));
    });

    /**
     * Counts each focusin listener added to the results and each abort listener added to a signal,
     * so a new attach shows.
     */
    const COUNT_WATCHES = `<script>
window.watches = 0;
window.holds = 0;
const listen = EventTarget.prototype.addEventListener;
EventTarget.prototype.addEventListener = function (type, listener, options) {
    if (type === 'focusin' && this.id === 'results') window.watches += 1;
    if (type === 'abort' && this instanceof AbortSignal) window.holds += 1;
    return listen.call(this, type, listener, options);
};
</script>`;

    type Counted = { watches: number; holds: number };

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
        // The view's heading took focus once the answer was released, and from the kept part,
        // which had landed before it.
        await movedOnce(page, { to: 'loaded', after: 'answer' });
        const record = await followedIn(page);
        const answered = record.findIndex((entry) => 'mark' in entry && entry.mark === 'answer');
        expect(record.slice(0, answered).at(-1)).toEqual(
            expect.objectContaining({ focus: 'results-heading' })
        );
    });

    test('reads a target changed since without attaching again', async ({ page }) => {
        await openApp(page);
        expect(await page.evaluate(() => (window as unknown as Counted).watches)).toBe(1);
        const holds = await page.evaluate(() => (window as unknown as Counted).holds);
        await page.evaluate(() => {
            (window as unknown as { target: (id: string) => void }).target('other-heading');
        });
        await expect
            .poll(() => page.evaluate(() => document.getElementById('other-heading')?.id))
            .toBe('other-heading');
        expect(await page.evaluate(() => (window as unknown as Counted).holds)).toBe(holds);
        await page.locator('#filter').focus();
        await page.evaluate(() => {
            (window as unknown as { clear: () => void }).clear();
        });
        await expect(page.locator('#other-heading')).toBeFocused();
        expect(await page.evaluate(() => (window as unknown as Counted).watches)).toBe(1);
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

test.describe('a part React takes away with focus inside', () => {
    const apps = { production: '', strict: '' };

    test.beforeAll(async () => {
        test.setTimeout(120_000);
        apps.production = await bundle('kept-unmount-page.tsx');
        apps.strict = await bundle('kept-unmount-page.tsx', { development: true });
    });

    const WAYS = { production: 'in production', strict: 'under StrictMode' } as const;

    /** Draws the scene named and waits for it. */
    const openScene = async (page: Page, scene: string, mode: keyof typeof apps = 'production') => {
        await servePage(page, {
            title: 'Kept focus',
            body: '<div id="root"></div>',
            head: `<script>window.scene = ${JSON.stringify(scene)}${
                mode === 'strict' ? '; window.strict = true' : ''
            }</script>`,
            script: apps[mode],
        });
        // Drawn once the root holds the scene, whose render put its actions in place.
        await page.waitForFunction(() => document.getElementById('root')?.hasChildNodes());
    };

    /** Calls one of the scene's actions, with what it is given, each drawn at once. */
    const act = (page: Page, name: string, given?: string) =>
        page.evaluate(
            ([action, value]) => {
                const run = (window as unknown as Unmount).act[action];
                if (!run) throw new Error(`the scene has no ${action}`);
                run(value);
            },
            [name, given] as const
        );

    /** Empties the list of focus the page saw, so what follows is all it holds. */
    const forget = (page: Page) =>
        page.evaluate(() => {
            (window as unknown as Unmount).focused = [];
        });

    const focusedList = (page: Page) => page.evaluate(() => (window as unknown as Unmount).focused);

    /** The id of what has focus, read into an open shadow root, and whether it is in one. */
    const deepFocus = (page: Page) =>
        page.evaluate(() => {
            let at = document.activeElement;
            while (at?.shadowRoot?.activeElement) at = at.shadowRoot.activeElement;
            if (!at) return '';
            const where = at.getRootNode() === document ? 'page' : 'root';
            return `${at.id || at.localName} in the ${where}`;
        });

    for (const mode of ['production', 'strict'] as const) {
        test(`lands on the fallback as the component holding the part unmounts with focus inside, ${WAYS[mode]}`, async ({
            page,
        }) => {
            await openScene(page, 'single', mode);
            await page.locator('#inside').focus();
            await forget(page);
            await act(page, 'unmount');
            await expect(page.locator('#results-heading')).toBeFocused();
            await pastLanding(page);
            expect(await focusedList(page)).toEqual(['results-heading']);
        });

        test(`lands on the fallback as an ancestor of the part unmounts with focus inside, ${WAYS[mode]}`, async ({
            page,
        }) => {
            await openScene(page, 'single', mode);
            await page.locator('#inside').focus();
            await act(page, 'unmountSection');
            await expect(page.locator('#results-heading')).toBeFocused();
        });

        test(`keeps a control through a render of a ref made afresh on every render, then lands as it goes, ${WAYS[mode]}`, async ({
            page,
        }) => {
            await openScene(page, 'inline', mode);
            await page.locator('#inside').focus();
            await act(page, 'render');
            await pastLanding(page);
            await expect(page.locator('#inside')).toBeFocused();
            await act(page, 'remove');
            await expect(page.locator('#results-heading')).toBeFocused();
        });
    }

    test('leaves focus on the body where no place outside the part is named', async ({ page }) => {
        await openScene(page, 'single');
        await act(page, 'noFallback');
        await page.locator('#inside').focus();
        await act(page, 'unmount');
        await pastLanding(page);
        expect(await deepFocus(page)).toBe('body in the page');
    });

    test('leaves focus where it is as the part unmounts with focus outside it', async ({
        page,
    }) => {
        await openScene(page, 'single');
        await page.locator('#outside').focus();
        await act(page, 'unmount');
        await pastLanding(page);
        await expect(page.locator('#outside')).toBeFocused();
    });

    test("lands once on the outer part's fallback as nested parts unmount with every inner place inside both", async ({
        page,
    }) => {
        await openScene(page, 'nested');
        await page.locator('#inside').focus();
        await forget(page);
        await act(page, 'unmount');
        await expect(page.locator('#outer-fallback')).toBeFocused();
        await pastLanding(page);
        expect(await focusedList(page)).toEqual(['outer-fallback']);
    });

    test("lands on an inner fallback that outlives nested parts before the outer part's target", async ({
        page,
    }) => {
        await openScene(page, 'nested');
        await act(page, 'outside');
        await page.locator('#inside').focus();
        await forget(page);
        await act(page, 'unmount');
        await expect(page.locator('#inner-fallback-outside')).toBeFocused();
        await pastLanding(page);
        expect(await focusedList(page)).toEqual(['inner-fallback-outside']);
    });

    test("lands once on the inner part's fallback as an inner part with an autofocused control unmounts", async ({
        page,
    }) => {
        await openScene(page, 'autofocused');
        await act(page, 'draw');
        await expect(page.locator('#apply')).toBeFocused();
        await forget(page);
        await act(page, 'unmount');
        await expect(page.locator('#inner-fallback')).toBeFocused();
        await pastLanding(page);
        expect(await focusedList(page)).toEqual(['inner-fallback']);
    });

    test('moves focus once as an autofocused control is removed inside nested parts that stay', async ({
        page,
    }) => {
        await openScene(page, 'autofocused');
        await act(page, 'draw');
        await expect(page.locator('#apply')).toBeFocused();
        await forget(page);
        await act(page, 'remove');
        await expect(page.locator('#inner-fallback')).toBeFocused();
        await pastLanding(page);
        expect(await focusedList(page)).toEqual(['inner-fallback']);
    });

    test("lands on the open shadow root's own element as a part inside it unmounts", async ({
        page,
    }) => {
        await openScene(page, 'shadowed');
        await page.locator('#part #inside').focus();
        await act(page, 'unmount');
        await expect.poll(() => deepFocus(page)).toBe('results-heading in the root');
    });

    test("lands on the page's element found outward from the root as the root's own goes with the part", async ({
        page,
    }) => {
        await openScene(page, 'shadowed');
        await page.locator('#part #inside').focus();
        await act(page, 'unmountWithHeading');
        await expect.poll(() => deepFocus(page)).toBe('results-heading in the page');
    });

    test('lands on a target changed in the commit that unmounts the part', async ({ page }) => {
        await openScene(page, 'changing');
        await page.locator('#inside').focus();
        await act(page, 'unmount');
        await expect(page.locator('#other-heading')).toBeFocused();
    });

    test('lands on the committed target where a render thrown into an error boundary unmounts the part', async ({
        page,
    }) => {
        await openScene(page, 'thrown');
        await page.locator('#inside').focus();
        await forget(page);
        await act(page, 'throwAway');
        await expect(page.locator('#failed')).toBeVisible();
        await expect(page.locator('#results-heading')).toBeFocused();
        await pastLanding(page);
        expect(await focusedList(page)).toEqual(['results-heading']);
    });

    test("lets the page's own request in the commit that unmounts the part win", async ({
        page,
    }) => {
        await openScene(page, 'moved');
        await page.locator('#inside').focus();
        await forget(page);
        await act(page, 'unmountAndMove');
        await expect(page.locator('#page-heading')).toBeFocused();
        await pastLanding(page);
        expect(await focusedList(page)).toEqual(['page-heading']);
    });

    test('lets a modal dialog holding the part hand focus back as it is removed', async ({
        page,
    }) => {
        await openScene(page, 'moved');
        await act(page, 'openDialog');
        await page.locator('dialog #inside').focus();
        await forget(page);
        await act(page, 'closeDialog');
        await expect(page.locator('#opener')).toBeFocused();
        await pastLanding(page);
        expect(await focusedList(page)).toEqual(['opener']);
    });

    test('still gives focus to a view drawn on arrival in a transition after the part unmounts', async ({
        page,
    }) => {
        await openScene(page, 'moved');
        await page.locator('#inside').focus();
        await forget(page);
        await page.keyboard.press('Enter');
        await expect(page.locator('#loaded')).toBeFocused();
        // The part's own landing came first, and the view's heading took its place.
        expect(await focusedList(page)).toEqual(['results-heading', 'loaded']);
    });

    test('lands where a control removed inside the part is followed by the part unmounting before the landing', async ({
        page,
    }) => {
        await openScene(page, 'moved');
        await page.locator('#inside').focus();
        await page.evaluate(() => {
            const { act } = window as unknown as Unmount;
            act['remove']?.();
            requestAnimationFrame(() => act['unmount']?.());
        });
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    test('lets a dialog that hands focus to its opener win where a control is removed before it goes', async ({
        page,
    }) => {
        await openScene(page, 'moved');
        await act(page, 'openDialog');
        await page.locator('dialog #inside').focus();
        await forget(page);
        await page.evaluate(() => {
            const { act } = window as unknown as Unmount;
            act['remove']?.();
            requestAnimationFrame(() => act['closeDialog']?.());
        });
        await expect(page.locator('#opener')).toBeFocused();
        await pastLanding(page);
        expect(await focusedList(page)).toEqual(['opener']);
    });

    test('lands on the target where one commit removes the control and draws a part on a ref made afresh again', async ({
        page,
    }) => {
        await openScene(page, 'inline');
        await page.locator('#inside').focus();
        await act(page, 'removeAndRender');
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    test('lands on the fallback outside as a hidden Activity hides the part with focus inside', async ({
        page,
    }) => {
        await openScene(page, 'hidden');
        await page.locator('#inside').focus();
        await act(page, 'hide');
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    test('lands on the fallback outside as one commit removes the control and a hidden Activity hides the part', async ({
        page,
    }) => {
        await openScene(page, 'hidden');
        await page.locator('#inside').focus();
        await act(page, 'removeAndHide');
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    test('lands on the fallback outside as a Suspense boundary hides the part with focus inside', async ({
        page,
    }) => {
        await openScene(page, 'hidden');
        await page.locator('#suspended-inside').focus();
        await act(page, 'suspend');
        await expect(page.locator('#waiting')).toBeVisible();
        await expect(page.locator('#other-heading')).toBeFocused();
    });

    test("lands on a plain part's fallback as a hook's part around it unmounts with focus inside", async ({
        page,
    }) => {
        await openScene(page, 'plainInside');
        await expect(page.locator('#inside')).toBeFocused();
        await act(page, 'unmount');
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    /** Empties the order the page recorded, so what follows is all it holds. */
    const forgetOrder = (page: Page) =>
        page.evaluate(() => {
            (window as unknown as Unmount).order = [];
        });

    const orderOf = (page: Page) => page.evaluate(() => (window as unknown as Unmount).order);

    test("moves focus once to a plain part's fallback where its control goes and the hook's part around it unmounts before the landing, a guard", async ({
        page,
    }) => {
        await openScene(page, 'plainInside');
        await expect(page.locator('#inside')).toBeFocused();
        await forget(page);
        await page.evaluate(() => {
            const { act } = window as unknown as Unmount;
            act['remove']?.();
            requestAnimationFrame(() => act['unmount']?.());
        });
        await expect(page.locator('#results-heading')).toBeFocused();
        await pastLanding(page);
        expect(await focusedList(page)).toEqual(['results-heading']);
    });

    test("moves focus once to a plain part's fallback where its control goes and the component holding it and a hook's part inside unmounts before the landing", async ({
        page,
    }) => {
        await openScene(page, 'plainAround');
        await page.locator('#plain-control').focus();
        await forget(page);
        await page.evaluate(() => {
            const { act } = window as unknown as Unmount;
            act['remove']?.();
            requestAnimationFrame(() => act['unmount']?.());
        });
        await expect(page.locator('#results-heading')).toBeFocused();
        await pastLanding(page);
        expect(await focusedList(page)).toEqual(['results-heading']);
    });

    for (const mode of ['production', 'strict'] as const)
        for (const first of [true, false])
            test(`moves focus once as a hook's part unmounts with focus inside, the observers' delivery ${first ? 'before' : 'after'} the hook's microtasks, ${WAYS[mode]}, a guard`, async ({
                page,
            }) => {
                await openScene(page, 'ordered', mode);
                await page.locator('#inside').focus();
                await forget(page);
                await forgetOrder(page);
                await act(page, first ? 'changeThenUnmount' : 'unmount');
                await expect(page.locator('#results-heading')).toBeFocused();
                await pastLanding(page);
                expect(await orderOf(page)).toEqual(
                    first ? ['delivery', 'cleanup'] : ['cleanup', 'delivery']
                );
                expect(await focusedList(page)).toEqual(['results-heading']);
            });

    test("moves focus once to a plain part's fallback as the hook's part around it unmounts with the observers' delivery first, a guard", async ({
        page,
    }) => {
        await openScene(page, 'plainInside');
        await expect(page.locator('#inside')).toBeFocused();
        await forget(page);
        await forgetOrder(page);
        await act(page, 'changeThenUnmount');
        await expect(page.locator('#results-heading')).toBeFocused();
        await pastLanding(page);
        expect(await orderOf(page)).toEqual(['delivery', 'cleanup']);
        expect(await focusedList(page)).toEqual(['results-heading']);
    });

    test("moves focus once to a plain part's fallback as the hook's part around it unmounts with the plain watch stopped in a layout cleanup, a guard", async ({
        page,
    }) => {
        await openScene(page, 'plainStopped');
        await page.locator('#inside').focus();
        await forget(page);
        await act(page, 'unmount');
        await expect(page.locator('#results-heading')).toBeFocused();
        await pastLanding(page);
        expect(await focusedList(page)).toEqual(['results-heading']);
    });

    const STOPPED_IN = {
        stoppedInEffect: 'useEffect',
        stoppedInLayoutEffect: 'useLayoutEffect',
    } as const;

    for (const [scene, effect] of Object.entries(STOPPED_IN))
        for (const by of ['click', 'timer'] as const)
            test(`moves focus once to the hook part's target as a plain part inside it, stopped in a ${effect} cleanup, unmounts from a ${by} with focus inside`, async ({
                page,
            }) => {
                await openScene(page, scene);
                await page.locator('#stopped').focus();
                await forget(page);
                if (by === 'click')
                    await page.evaluate(() => {
                        document.getElementById('stopped')?.click();
                    });
                else await act(page, 'later');
                await expect(page.locator('#results-heading')).toBeFocused();
                await pastLanding(page);
                expect(await focusedList(page)).toEqual(['results-heading']);
            });

    for (const [scene, effect] of Object.entries(STOPPED_IN))
        test(`moves focus once to the hook part's target where the hook's part unmounts the frame after a plain part inside it, stopped in a ${effect} cleanup, unmounts with focus inside`, async ({
            page,
        }) => {
            await openScene(page, scene);
            await page.locator('#stopped').focus();
            await forget(page);
            await page.evaluate(() => {
                const { act } = window as unknown as Unmount;
                document.getElementById('stopped')?.click();
                requestAnimationFrame(() => act['unmountHook']?.());
            });
            await expect(page.locator('#results-heading')).toBeFocused();
            await pastLanding(page);
            expect(await focusedList(page)).toEqual(['results-heading']);
        });

    test("lands on the fallback where a script takes a hook's part away while React keeps it mounted", async ({
        page,
    }) => {
        await openScene(page, 'scripted');
        await page.locator('#inside').focus();
        await act(page, 'takeAway');
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    test("moves focus once to the fallback where a script takes a hook's part away and React unmounts it before the landing", async ({
        page,
    }) => {
        await openScene(page, 'scripted');
        await page.locator('#inside').focus();
        await forget(page);
        await page.evaluate(() => {
            const { act } = window as unknown as Unmount;
            act['takeAway']?.();
            requestAnimationFrame(() => act['unmount']?.());
        });
        await expect(page.locator('#results-heading')).toBeFocused();
        await pastLanding(page);
        expect(await focusedList(page)).toEqual(['results-heading']);
    });

    test("leaves a plain part inside a hook's part its control through StrictMode's second attach", async ({
        page,
    }) => {
        await openScene(page, 'plainInside', 'strict');
        await expect(page.locator('#inside')).toBeFocused();
        await act(page, 'remove');
        await expect(page.locator('#plain-target')).toBeFocused();
    });

    test('runs on a later keepFocus of the element a hook holds, as the newest holder', async ({
        page,
    }) => {
        await openScene(page, 'shared');
        await act(page, 'watch');
        await page.locator('#inside').focus();
        await act(page, 'remove');
        await expect(page.locator('#other-heading')).toBeFocused();
    });

    test('lets an outer part ask for a part the page still watches once the hook lets it go', async ({
        page,
    }) => {
        await openScene(page, 'shared');
        await act(page, 'watch');
        await act(page, 'unhook');
        await page.locator('#inside').focus();
        await act(page, 'unmount');
        await expect(page.locator('#other-heading')).toBeFocused();
    });

    test("lands on the page's element as a part goes with the host of its open shadow root", async ({
        page,
    }) => {
        await openScene(page, 'hostGone');
        await page.locator('#part #inside').focus();
        await act(page, 'unmount');
        await expect.poll(() => deepFocus(page)).toBe('results-heading in the page');
    });

    test("keeps a page's watch of the element keeping the control once the hook lets go of it", async ({
        page,
    }) => {
        await openScene(page, 'shared');
        await act(page, 'watch');
        await page.locator('#inside').focus();
        await act(page, 'unhook');
        await pastLanding(page);
        await expect(page.locator('#inside')).toBeFocused();
        await act(page, 'remove');
        await expect(page.locator('#other-heading')).toBeFocused();
    });

    test("lands on the app frame's body as a part with no place outside goes before its landing", async ({
        page,
    }) => {
        await openScene(page, 'appFrame');
        await page.locator('#inside').focus();
        await page.evaluate(() => {
            const { act } = window as unknown as Unmount;
            act['remove']?.();
            requestAnimationFrame(() => act['unmount']?.());
        });
        await expect(page.locator('#app-body')).toBeFocused();
    });

    test('moves focus once where a plain part loses its control and an Activity hides both before the landing', async ({
        page,
    }) => {
        await openScene(page, 'plainInsideHidden');
        await expect(page.locator('#inside')).toBeFocused();
        await forget(page);
        await page.evaluate(() => {
            const { act } = window as unknown as Unmount;
            act['remove']?.();
            requestAnimationFrame(() => act['hide']?.());
        });
        await expect(page.locator('#results-heading')).toBeFocused();
        await pastLanding(page);
        expect(await focusedList(page)).toEqual(['results-heading']);
    });

    for (const how of ['unmount', 'hide'] as const)
        test(`lands on the newest holder's target as a hook part a page also watches goes by ${how}`, async ({
            page,
        }) => {
            await openScene(page, 'sharedAlone');
            await act(page, 'watch');
            await page.locator('#inside').focus();
            await act(page, how);
            await expect(page.locator('#other-heading')).toBeFocused();
        });

    test("keeps a page's watch of a part whose display is contents once the hook lets go of it", async ({
        page,
    }) => {
        await openScene(page, 'contents');
        await act(page, 'watch');
        await page.locator('#inside').focus();
        await act(page, 'unhook');
        await pastLanding(page);
        await expect(page.locator('#inside')).toBeFocused();
        await act(page, 'remove');
        await expect(page.locator('#other-heading')).toBeFocused();
    });

    test("keeps an autofocused control in a part whose display is contents through StrictMode's second attach", async ({
        page,
    }) => {
        await openScene(page, 'contents', 'strict');
        await expect(page.locator('#inside')).toBeFocused();
        await act(page, 'remove');
        await expect(page.locator('#results-heading')).toBeFocused();
    });

    test('moves nothing where a render hides a wrapper around a part on a merged ref made afresh by a class, a guard', async ({
        page,
    }) => {
        await openScene(page, 'merged');
        await page.locator('#inside').focus();
        await forget(page);
        await act(page, 'hide');
        await pastLanding(page);
        expect(await focusedList(page)).toEqual([]);
    });

    for (const how of ['hidden', 'inert'] as const)
        test(`moves focus once to the fallback where a render sets ${how} on a wrapper around a part on a merged ref made afresh`, async ({
            page,
        }) => {
            await openScene(page, 'merged');
            await page.locator('#inside').focus();
            await forget(page);
            await act(page, 'hideByAttribute', how);
            await expect(page.locator('#results-heading')).toBeFocused();
            await pastLanding(page);
            expect(await focusedList(page)).toEqual(['results-heading']);
        });

    test("moves nothing where an effect's second run under StrictMode puts focus on the body", async ({
        page,
    }) => {
        await openScene(page, 'blurred', 'strict');
        await pastLanding(page);
        expect(await deepFocus(page)).toBe('body in the page');
        expect(await focusedList(page)).toEqual(['inside']);
    });
});
