import { expect, type Page, test } from '@playwright/test';

import { bundle } from './bundle.js';
import type { Unmount } from './kept-unmount-page.js';
import { followedIn, following, movedOnce, pastLanding, servePage } from './page.js';

/*
 * Focus moved by `keepFocus` and `useKeptFocus` once a later change takes away the control that had
 * it inside a watched part, in Chromium, WebKit and Firefox: a removal lands on the target, then a
 * fallback, then the main content in the part's own root and never the host page's, a control made
 * hidden, inert or disabled lands too, a keyed reorder moves nothing, focus the visitor moved out of
 * the part first or during the wait stays, a page's own `moveFocus` for the same change wins, a
 * request asked within a second takes the place it landed on while a key press or a second ends
 * that, the innermost of nested parts keeps the control, an open and a closed shadow root find
 * their own heading, a fallback behind a modal dialog is passed over, and a page gone out of sight
 * before the landing, a signal aborted before it and the whole part removed move nothing, and a
 * walk up the page past a form whose controls are named for what it climbs by returns. In WebKit,
 * a click that leaves a button without focus moves nothing. With React, a `useArrivalFocus` view
 * drawn in a transition after the landing still takes focus, and the hook reads a target changed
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

test.describe('a part React keeps focus in', () => {
    const apps = { production: '', strict: '' };

    test.beforeAll(async () => {
        test.setTimeout(120_000);
        apps.production = following() + (await bundle('kept-focus-page.tsx'));
        apps.strict = following() + (await bundle('kept-focus-page.tsx', { development: true }));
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

    /** Calls one of the scene's actions, each drawn at once. */
    const act = (page: Page, name: string) =>
        page.evaluate((action) => {
            const run = (window as unknown as Unmount).act[action];
            if (!run) throw new Error(`the scene has no ${action}`);
            run();
        }, name);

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

    test('moves nothing where a render hides a wrapper around a part on a merged ref made afresh', async ({
        page,
    }) => {
        await openScene(page, 'merged');
        await page.locator('#inside').focus();
        await forget(page);
        await act(page, 'hide');
        await pastLanding(page);
        expect(await focusedList(page)).toEqual([]);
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
