import { once } from 'node:events';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

import { expect, type Page, test } from '@playwright/test';

import { bundle } from './bundle.js';
import { countLeaks, leaksOf, listenersOn, openCounted } from './leaks.js';
import { box, frames, ORIGIN, servePage, stillClock, tabKey } from './page.js';

/*
 * Focus moved once a change is drawn, by `moveFocus` and through React's `useFocusAfterDraw` and
 * `useArrivalFocus`, in Chromium, WebKit and Firefox: an id drawn after the request found, a target
 * gone, hidden, inert or off passed over for its fallbacks, focus a visitor moved since the request
 * left where it is, a control asked for twice focused twice, a request called off, one a long task
 * holds past a second on a page in sight landed, one whose frame comes more than ten seconds late
 * dropped, one asked while the page was out of sight, or before it went, dropped, a view that joins
 * views asked before the page went out of sight landed, and a view's heading focused when its key
 * changes but never as the page first draws. A press inside a frame of the page's own origin that
 * holds no piece, one added inside a frame, loaded again, still loading, added after the page's
 * load, in its next page before that page's load, written by the page or inside a shadow root among
 * them, or inside an object, leaves focus where it is as the view it opens arrives, focus entering
 * such a frame, a frame of another origin or a frame that went on to one leaves no press of the
 * page's standing, with no page error, while focus a page moves into a frame holding a piece and
 * back leaves the press for the view, and focus it leaves there stays, a keydown with no key counts
 * for nothing, a frame's document is heard once however many pieces are attached in it, and an id
 * asked for from a widget's shadow root, or from a frame inside one, is found in that root first
 * and then in each root around it out to the page, an id asked from a closed root is looked for
 * from its host, and a page with an element named host neither holds the walk nor throws. A request
 * still waiting as its component unmounts lands, from a row removed at once, after an await, from a
 * timer or in a transition, from a transition an urgent update overtook, on its fallback where the
 * transition draws its target, and from a component an `Activity` hides, unless the visitor moved
 * focus first. One made in a commit before its component goes lands, one asked from a ref as its
 * component first draws lands, one whose target an `Activity` hides with its component is held
 * until it shows, one asked after an await by a component that has gone lands, one asked late by a
 * component in a shadow root since gone finds an id only the page holds, and one asked once the
 * visitor is on the next screen leaves focus there, whatever place it names. A request asked not to
 * scroll focuses a fallback, the main content or its target with the page still, or its fallbacks
 * alone while its target scrolls into view, from React too, and an app frame's body is focused in
 * place either way. A view that loads after a press leaves focus where the visitor moved it by
 * click or by key, or a script moved it, and takes it with no move or where the load removed the
 * control pressed. It takes none for a key that changes past five seconds after a press, from the
 * body after a press on a control that stays, or from a timer. It takes focus for a file chosen in
 * a field it removes and for files dropped, but not for a field that stays, a select or radios, in
 * place of a loading view that took focus, but not beside one, in a section of a panel or long
 * after an error replaced the loading view. A place kept in the address takes it as Back and
 * Forward change it, but a view Back first draws and what Back fetches after take none. A hash
 * router's view takes focus by a link and by a button that sets the fragment, while a view first
 * drawn above a heading Back changes takes none, nor a view asked after a Back whose view was
 * called off after its frame. A file field a view removes inside a frame brings that view focus,
 * and a view first drawn soon after a loading view left with nothing in its place takes none.
 * With `checkVisibility` taken from the page, as jsdom has none, `keepFocus`, a grid of cells, a
 * form's refusal and a late request from React still move focus, with no page error.
 *
 * A browser run headless cannot be sent out of sight, nor made to order its frames and its
 * visibility events as a real one does in each engine, so the tests that need the page out of sight
 * set what `document.hidden` and `document.visibilityState` read and send the event themselves, and
 * take the stand-ins away again.
 */

const BODY =
    '<main><button id="pressed">Save</button><button id="other">Other</button>' +
    '<div id="later"></div><button id="hidden" hidden>Hidden</button>' +
    '<div inert><button id="inert">Inert</button></div><button id="off" disabled>Off</button>' +
    '<h2 id="heading" tabindex="-1">Round 2</h2></main>';

const SCRIPT = `import { focusOnArrival, moveFocus } from './controls.js';
window.moveFocus = moveFocus;
window.focusOnArrival = focusOnArrival;
window.outOfSight = (hidden, told) => {
    Object.defineProperty(document, 'hidden', { value: hidden, configurable: true });
    const state = hidden ? 'hidden' : 'visible';
    Object.defineProperty(document, 'visibilityState', { value: state, configurable: true });
    if (told) document.dispatchEvent(new Event('visibilitychange'));
};
window.inSight = () => {
    delete document.hidden;
    delete document.visibilityState;
};
window.ready = true;`;

type Mover = {
    moveFocus: (
        target: string | Element | null,
        options?: {
            fallbacks?: readonly (string | Element | null)[];
            from?: Element | null;
            preventScroll?: boolean | 'fallbacks' | undefined;
        }
    ) => () => void;
    focusOnArrival: (heading: string, options?: { changed?: boolean }) => () => void;
    /** Sets what the page reads of its being in sight, and sends the event where `told`. */
    outOfSight: (hidden: boolean, told: boolean) => void;
    /** Takes away what `outOfSight` set, so the page reads its own state again. */
    inSight: () => void;
};

/**
 * Waits for what a late move of focus would take to land, before a check that focus stayed: React's
 * draw, a transition's among them, the frame `useFocusAfterDraw` waits for once its component has
 * gone and the frame of the `moveFocus` it calls, with frames to spare, all on the page's frames
 * rather than a fixed time.
 */
const settled = (page: Page) => frames(page, 6);

/**
 * Presses a button by Enter with focus on it, since Safari leaves focus off a button a pointer
 * presses.
 */
const press = async (page: Page, selector: string) => {
    await page.locator(selector).focus();
    await page.keyboard.press('Enter');
};

/** Calls one of the page's functions, in a task of its own. */
const run = (page: Page, name: string) =>
    page.evaluate((call) => {
        (window as unknown as Record<string, () => void>)[call]?.();
    }, name);

const open = async (page: Page) => {
    await servePage(page, { title: 'Focus', body: BODY, script: SCRIPT });
    await page.waitForFunction(() => 'ready' in window);
    await page.locator('#pressed').focus();
};

test('goes on to a fallback where the target holds focus already but refuses it', async ({
    page,
}) => {
    await open(page);
    // A section with no tabindex, which takes no focus, holding the button that has it.
    await page.evaluate(() => {
        document.body.insertAdjacentHTML(
            'beforeend',
            '<section id="results"><button type="button" id="inside">Inside</button></section>' +
                '<h2 id="found" tabindex="-1">Results</h2>'
        );
        document.querySelector<HTMLElement>('#inside')?.focus();
        (window as unknown as Mover).moveFocus('results', { fallbacks: ['found'] });
    });
    await expect(page.locator('#found')).toBeFocused();
});

test('focuses a control drawn after the request, by its id, once the change is drawn', async ({
    page,
}) => {
    await open(page);
    await page.evaluate(() => {
        (window as unknown as Mover).moveFocus('added');
        const added = document.createElement('button');
        added.id = 'added';
        added.textContent = 'Added';
        document.querySelector('#later')?.append(added);
    });
    await expect(page.locator('#added')).toBeFocused();
});

test('passes over a target that is gone, hidden, inert or off for the first fallback that takes focus', async ({
    page,
}) => {
    await open(page);
    await page.evaluate(() => {
        (window as unknown as Mover).moveFocus('gone', {
            fallbacks: ['hidden', 'inert', 'off', 'heading'],
        });
    });
    await expect(page.locator('#heading')).toBeFocused();
    // A target taken away before the frame, as a removed control is, falls back too.
    await page.locator('#pressed').focus();
    await page.evaluate(() => {
        const other = document.querySelector('#other');
        (window as unknown as Mover).moveFocus(other, { fallbacks: ['pressed'] });
        other?.remove();
    });
    await expect(page.locator('#pressed')).toBeFocused();
});

test('lands a request whose frame a long task holds past a second, with the page in sight', async ({
    page,
}) => {
    await open(page);
    await page.evaluate(() => {
        (window as unknown as Mover).moveFocus('heading');
        // A render that holds the page longer than a second, as on a slow phone or a busy runner.
        const until = performance.now() + 1200;
        while (performance.now() < until);
    });
    await expect(page.locator('#heading')).toBeFocused();
});

test('drops a request whose frame comes more than ten seconds late, with the page in sight', async ({
    page,
}) => {
    await stillClock(page.clock);
    await open(page);
    await page.evaluate(() => {
        (window as unknown as Mover).moveFocus('heading');
    });
    // The frame runs only once the clock has jumped, as a frame held back with no event would.
    await page.clock.fastForward(10_500);
    await page.clock.runFor(100);
    await expect(page.locator('#pressed')).toBeFocused();
});

test('drops a request whose page went out of sight and came back before its frame', async ({
    page,
}) => {
    await open(page);
    await page.evaluate(() => {
        const mover = window as unknown as Mover;
        mover.moveFocus('heading');
        mover.outOfSight(true, true);
        mover.outOfSight(false, true);
        mover.inSight();
    });
    await settled(page);
    await expect(page.locator('#pressed')).toBeFocused();
});

test('drops a request whose page went out of sight before its frame, told of no return', async ({
    page,
}) => {
    await open(page);
    await page.evaluate(() => {
        const mover = window as unknown as Mover;
        mover.moveFocus('heading');
        mover.outOfSight(true, true);
        // Back in sight with no event yet, as where the waiting frame runs before the page is told.
        mover.inSight();
    });
    await settled(page);
    await expect(page.locator('#pressed')).toBeFocused();
});

test('drops a request whose frame runs while the page is out of sight', async ({ page }) => {
    await open(page);
    await page.evaluate(() => {
        const mover = window as unknown as Mover;
        mover.moveFocus('heading');
        mover.outOfSight(true, false);
    });
    await settled(page);
    await page.evaluate(() => {
        (window as unknown as Mover).inSight();
    });
    await expect(page.locator('#pressed')).toBeFocused();
});

test('drops a request asked while the page is out of sight, though its frame comes first', async ({
    page,
}) => {
    await open(page);
    await page.evaluate(() => {
        const mover = window as unknown as Mover;
        mover.outOfSight(true, false);
        mover.moveFocus('heading');
        // Back in sight with no event yet, as where a frame runs before the page is told.
        mover.inSight();
    });
    await settled(page);
    await expect(page.locator('#pressed')).toBeFocused();
});

test('lands a view that joins views asked before the page went out of sight and came back', async ({
    page,
}) => {
    await open(page);
    // A press, so the views asked answer one.
    await press(page, '#pressed');
    await page.evaluate(() => {
        const mover = window as unknown as Mover;
        mover.focusOnArrival('other', { changed: true });
        mover.outOfSight(true, true);
        mover.outOfSight(false, true);
        mover.inSight();
        mover.focusOnArrival('heading', { changed: true });
    });
    await expect(page.locator('#heading')).toBeFocused();
});

test('leaves focus a visitor moved since the request, and calls a request off', async ({
    page,
}) => {
    await open(page);
    await page.evaluate(() => {
        (window as unknown as Mover).moveFocus('heading');
        document.querySelector<HTMLElement>('#other')?.focus();
    });
    await settled(page);
    await expect(page.locator('#other')).toBeFocused();
    await page.evaluate(() => {
        const cancel = (window as unknown as Mover).moveFocus('heading');
        cancel();
    });
    await settled(page);
    await expect(page.locator('#other')).toBeFocused();
    // Focus that fell to the page's body is free, as a removed control leaves it.
    await page.evaluate(() => {
        (document.activeElement as HTMLElement | null)?.blur();
        (window as unknown as Mover).moveFocus('heading');
    });
    await expect(page.locator('#heading')).toBeFocused();
});

test('focuses a control asked for twice, each time', async ({ page }) => {
    await open(page);
    for (const _ of [1, 2]) {
        await page.locator('#pressed').focus();
        await page.evaluate(() => {
            (window as unknown as Mover).moveFocus('other');
        });
        await expect(page.locator('#other')).toBeFocused();
    }
});

test('passes over a control marked off, and falls to the main content with no fallback left', async ({
    page,
}) => {
    await open(page);
    await page.evaluate(() => {
        document.querySelector('#other')?.setAttribute('aria-disabled', 'true');
        document.querySelector('main')?.setAttribute('tabindex', '-1');
        (window as unknown as Mover).moveFocus('other', { fallbacks: ['gone'] });
    });
    await expect(page.locator('main')).toBeFocused();
});

/** A page whose heading sits far above a target, with room below the target to scroll into. */
const TALL =
    '<main><h2 id="heading" tabindex="-1">Results</h2><button id="hidden" hidden>Hidden</button>' +
    '<div class="room"></div><button id="target">Target</button><div class="room"></div></main>';

/** Room taller than any screen, so what sits past it is out of view. */
const ROOM = '.room { block-size: 200vh; }';

const openTall = async (page: Page, body = TALL) => {
    await servePage(page, { title: 'Focus', body, script: SCRIPT, css: ROOM });
    await page.waitForFunction(() => 'ready' in window);
};

/**
 * Scrolls the target into view and focuses it there without scrolling again, as `focusStill` in
 * the toast's tests does, and returns how far the page is scrolled.
 */
const atTarget = async (page: Page): Promise<number> => {
    await page.locator('#target').evaluate((element) => {
        element.scrollIntoView({ block: 'center' });
        (element as HTMLElement).focus({ preventScroll: true });
    });
    await expect(page.locator('#target')).toBeFocused();
    return page.evaluate(() => window.scrollY);
};

/** Where the element is drawn against the viewport: above it, inside it or below it. */
const placed = (page: Page, selector: string) =>
    page.locator(selector).evaluate((element) => {
        const { top, bottom } = element.getBoundingClientRect();
        if (bottom <= 0) return 'above';
        return top >= window.innerHeight ? 'below' : 'inside';
    });

/** Takes the target away and asks for it, with the options given, in one task. */
const askGone = (
    page: Page,
    options: { fallbacks?: readonly string[]; preventScroll?: boolean | 'fallbacks' | undefined }
) =>
    page.evaluate((given) => {
        const target = document.querySelector('#target');
        target?.remove();
        (window as unknown as Mover).moveFocus(target, given);
    }, options);

/*
 * Playwright cannot prove a scroll never comes, so each test that finds the page still waits for
 * the focus and then the frames `settled` waits for, and reads the scroll once. The run without the
 * option waits the same way and finds the page scrolled, in WebKit too, which scrolls to a focused
 * element in a task after the focus, so the wait is known to outlast that scroll. A wait checked by
 * a run that must see the scroll is the way to show one that never comes.
 */
test('focuses a fallback without scrolling the page, where asked to', async ({ page }) => {
    await openTall(page);
    const before = await atTarget(page);
    expect(await placed(page, '#heading')).toBe('above');
    await askGone(page, { fallbacks: ['hidden', 'heading'], preventScroll: true });
    await expect(page.locator('#heading')).toBeFocused();
    await settled(page);
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
});

test('scrolls the page to a fallback it focuses, where not asked otherwise', async ({ page }) => {
    await openTall(page);
    const before = await atTarget(page);
    await askGone(page, { fallbacks: ['hidden', 'heading'] });
    await expect(page.locator('#heading')).toBeFocused();
    await settled(page);
    expect(await placed(page, '#heading')).toBe('inside');
    expect(await page.evaluate(() => window.scrollY)).not.toBe(before);
});

test('focuses a target below the fold without scrolling the page, where asked to', async ({
    page,
}) => {
    await openTall(page);
    await page.locator('#heading').focus();
    expect(await placed(page, '#target')).toBe('below');
    await page.evaluate(() => {
        (window as unknown as Mover).moveFocus('target', { preventScroll: true });
    });
    await expect(page.locator('#target')).toBeFocused();
    await settled(page);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('scrolls a target below the fold into view, where not asked otherwise', async ({ page }) => {
    await openTall(page);
    await page.locator('#heading').focus();
    expect(await placed(page, '#target')).toBe('below');
    await page.evaluate(() => {
        (window as unknown as Mover).moveFocus('target');
    });
    await expect(page.locator('#target')).toBeFocused();
    await settled(page);
    expect(await placed(page, '#target')).toBe('inside');
});

test('reads any other value that is true as asking for every place, as focus does', async ({
    page,
}) => {
    await openTall(page);
    const before = await atTarget(page);
    await page.evaluate(() => {
        const target = document.querySelector('#target');
        target?.remove();
        // A page without types may pass any value, which focus's own option reads as true or not.
        const any = 'yes' as unknown as boolean;
        (window as unknown as Mover).moveFocus(target, {
            fallbacks: ['heading'],
            preventScroll: any,
        });
    });
    await expect(page.locator('#heading')).toBeFocused();
    await settled(page);
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
});

test('keeps the options a request was asked with, though the page changes them before it lands', async ({
    page,
}) => {
    await openTall(page);
    const before = await atTarget(page);
    await page.evaluate(() => {
        const target = document.querySelector('#target');
        target?.remove();
        const options: { fallbacks: string[]; preventScroll: boolean } = {
            fallbacks: ['heading'],
            preventScroll: true,
        };
        (window as unknown as Mover).moveFocus(target, options);
        options.fallbacks = ['gone'];
        options.preventScroll = false;
    });
    await expect(page.locator('#heading')).toBeFocused();
    await settled(page);
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
});

test('scrolls a target below the fold into view where asked to spare only the fallbacks', async ({
    page,
}) => {
    await openTall(page);
    await page.locator('#heading').focus();
    expect(await placed(page, '#target')).toBe('below');
    await page.evaluate(() => {
        (window as unknown as Mover).moveFocus('target', { preventScroll: 'fallbacks' });
    });
    await expect(page.locator('#target')).toBeFocused();
    await expect.poll(() => placed(page, '#target')).toBe('inside');
});

test('focuses a fallback without scrolling the page where asked to spare the fallbacks', async ({
    page,
}) => {
    await openTall(page);
    const before = await atTarget(page);
    expect(await placed(page, '#heading')).toBe('above');
    await askGone(page, { fallbacks: ['hidden', 'heading'], preventScroll: 'fallbacks' });
    await expect(page.locator('#heading')).toBeFocused();
    await settled(page);
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
});

test('focuses the main content without scrolling the page where asked to spare the fallbacks', async ({
    page,
}) => {
    // The target sits after the main content, past room, so the main content is out of view at
    // the target, and the walk from the target ends there.
    await openTall(
        page,
        '<main tabindex="-1"><h1>Results</h1></main><div class="room"></div>' +
            '<footer><button id="target">Target</button></footer><div class="room"></div>'
    );
    const before = await atTarget(page);
    expect(await placed(page, 'main')).toBe('above');
    await askGone(page, { preventScroll: 'fallbacks' });
    await expect(page.locator('main')).toBeFocused();
    await settled(page);
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
});

for (const preventScroll of [undefined, true])
    test(`focuses an app frame's body without scrolling it or the page, ${preventScroll ? 'asked' : 'unasked'}`, async ({
        page,
    }) => {
        // A phone on its side, with the frame between room above and below, so the page scrolls
        // whole and the frame's top, its bar and the top of its body, is scrolled out of view.
        await page.setViewportSize({ width: 844, height: 400 });
        const lines = Array.from(
            { length: 30 },
            (_, index) => `<p>Round ${String(index + 1)} of the game so far.</p>`
        );
        lines.splice(15, 0, '<button id="target">Target</button>');
        await openTall(
            page,
            '<div class="room"></div><div class="dk-app">' +
                '<header class="dk-app-bar"><h1 class="dk-app-title">Round 3</h1></header>' +
                `<main class="dk-app-body" tabindex="-1">${lines.join('')}` +
                '<button id="hidden" hidden>Hidden</button></main></div><div class="room"></div>'
        );
        await page.evaluate(() => {
            const app = document.querySelector('.dk-app');
            if (app) window.scrollBy(0, app.getBoundingClientRect().top + 120);
        });
        const body = page.locator('.dk-app-body');
        await body.evaluate((element) => {
            const target = element.querySelector('#target');
            if (target)
                element.scrollTop +=
                    target.getBoundingClientRect().top -
                    element.getBoundingClientRect().bottom +
                    80;
            (target as HTMLElement | null)?.focus({ preventScroll: true });
        });
        await expect(page.locator('#target')).toBeFocused();
        const before = await page.evaluate(() => window.scrollY);
        const scrolled = await body.evaluate((element) => element.scrollTop);
        expect(scrolled).toBeGreaterThan(0);
        expect(await body.evaluate((element) => element.getBoundingClientRect().top)).toBeLessThan(
            0
        );
        await askGone(page, { fallbacks: ['hidden'], preventScroll });
        await expect(body).toBeFocused();
        await settled(page);
        expect(await body.evaluate((element) => element.scrollTop)).toBe(scrolled);
        expect(await page.evaluate(() => window.scrollY)).toBe(before);
    });

for (const [wait, lands] of [
    [1000, true],
    [6000, false],
] as const)
    test(`${lands ? 'hands' : 'takes nothing for'} a Back whose view was called off before it landed ${lands ? 'back to' : 'for'} a view asked ${wait === 1000 ? 'a second' : 'six seconds'} later`, async ({
        page,
    }) => {
        await stillClock(page.clock);
        await servePage(page, {
            title: 'Focus',
            body: BODY + '<h2 id="afterwards" tabindex="-1">Afterwards</h2>',
            script: `import { focusOnArrival } from './controls.js';
// An entry pushed by a press, since Firefox passes over one pushed with no activation on Back.
document.querySelector('#other').addEventListener('click', () => {
    history.pushState(null, '', '?step=2');
});
window.addEventListener('popstate', () => {
    let stop = () => undefined;
    // A frame asked before the view's, which calls the view off before it lands.
    requestAnimationFrame(() => stop());
    stop = focusOnArrival('heading', { changed: true });
    setTimeout(() => focusOnArrival('afterwards', { changed: true }), ${String(wait)});
});
window.ready = true;`,
        });
        await page.waitForFunction(() => 'ready' in window);
        await press(page, '#other');
        // Time passes between the press and Back, as a visitor's does.
        await page.clock.runFor(1000);
        await page.goBack();
        await page.clock.runFor(100);
        await expect(page.locator('#heading')).not.toBeFocused();
        await page.clock.runFor(wait);
        await page.clock.runFor(100);
        if (lands) await expect(page.locator('#afterwards')).toBeFocused();
        else {
            await expect(page.locator('#afterwards')).not.toBeFocused();
            await expect(page.locator('#other')).toBeFocused();
        }
    });

test("focuses the view a file chosen in a frame holding a piece brings as it removes the frame's field", async ({
    page,
}) => {
    await stillClock(page.clock);
    await servePage(page, {
        title: 'Focus',
        body:
            '<h2 id="imported" tabindex="-1" hidden>Imported</h2>' +
            '<iframe title="Upload" srcdoc="<input type=file id=list aria-label=List><button type=button id=help>Help</button>"></iframe>',
        script: `import { attachBusy, focusOnArrival } from './controls.js';
const frame = document.querySelector('iframe');
if (frame.contentDocument?.readyState !== 'complete' || !frame.contentDocument.querySelector('#list'))
    await new Promise((loaded) => frame.addEventListener('load', loaded, { once: true }));
const inner = frame.contentDocument;
attachBusy(inner.querySelector('#help'));
const list = inner.querySelector('#list');
list.addEventListener('change', () => {
    list.remove();
    const imported = document.querySelector('#imported');
    imported.hidden = false;
    // The field pressed, since the request is asked once the change that removed it is made.
    focusOnArrival(imported, { from: list });
});
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    const chooser = page.waitForEvent('filechooser');
    await page.frameLocator('iframe').locator('#list').click();
    await (
        await chooser
    ).setFiles({ name: 'list.csv', mimeType: 'text/csv', buffer: Buffer.from('Ana,12\n') });
    await expect(page.locator('#imported')).toBeVisible();
    await page.clock.runFor(100);
    await expect(page.locator('#imported')).toBeFocused();
});

test.describe('in React', () => {
    let app = '';
    test.beforeAll(async () => {
        test.setTimeout(120_000);
        app = await bundle('focus-page.tsx');
    });

    test('moves focus to the next control as one removes itself, and to a heading once none is left', async ({
        page,
    }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        await page.locator('#remove-Ann').click();
        await expect(page.locator('#remove-Ben')).toBeFocused();
        await page.locator('#remove-Ben').click();
        await expect(page.locator('#players')).toBeFocused();
    });

    test('leaves a button given the ref in the Tab order, and focuses it as its key changes', async ({
        page,
        browserName,
    }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        await expect(page.locator('#change')).not.toHaveAttribute('tabindex', /.*/);
        // The key changes from another button, so focus can only reach this one by the hook.
        await press(page, '#bump');
        await expect(page.locator('#change')).toHaveText('Change round 2');
        await expect(page.locator('#change')).toBeFocused();
        await page.keyboard.press(tabKey(browserName));
        await expect(page.locator('#after-change')).toBeFocused();
        await page.keyboard.press(`Shift+${tabKey(browserName)}`);
        await expect(page.locator('#change')).toBeFocused(); // A link with no address takes focus no other way, so it is given a tabindex as a heading is.
        await expect(page.locator('#link-title')).toHaveAttribute('tabindex', '-1');
    });

    test("focuses a view's heading when its key changes, but never as the page first draws", async ({
        page,
    }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        await expect(page.locator('#round')).toHaveAttribute('tabindex', '-1');
        await settled(page);
        await expect(page.locator('#round')).not.toBeFocused();
        await page.locator('#next').click();
        await expect(page.locator('#round')).toHaveText('Round 2');
        await expect(page.locator('#round')).toBeFocused();
    });

    test('focuses a control a save turns on after an await, though the frame comes before the render', async ({
        page,
    }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        // A frame due at once, as one late under load is, comes before React draws what the save
        // set, which it draws in a task of its own.
        await page.evaluate(() => {
            window.requestAnimationFrame = (callback) => {
                queueMicrotask(() => {
                    callback(performance.now());
                });
                return 0;
            };
        });
        await page.locator('#save').click();
        await expect(page.locator('#saved-next')).toBeFocused();
    });

    test('focuses a control a sibling draws, turned on after an await, though the frame comes before the render', async ({
        page,
    }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        // A frame due at once comes before React draws the sibling the save turned the control
        // on in.
        await page.evaluate(() => {
            window.requestAnimationFrame = (callback) => {
                queueMicrotask(() => {
                    callback(performance.now());
                });
                return 0;
            };
        });
        await page.locator('#sibling-save').click();
        await expect(page.locator('#sibling-next')).toBeFocused();
    });

    test('focuses a control a save pressed inside a shadow root turns on after an await', async ({
        page,
    }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        await page.locator('#shadow-save').focus();
        await page.keyboard.press('Enter');
        await expect(page.locator('#shadow-next')).toBeFocused();
    });

    test("focuses a view's heading when a press inside a shadow root changes its key", async ({
        page,
    }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        await press(page, '#shadow-bump');
        await expect(page.locator('#shadow-round')).toHaveText('Widget round 2');
        await expect(page.locator('#shadow-round')).toBeFocused();
    });

    test('moves focus asked for late, by an id inside a shadow root, by a component since gone', async ({
        page,
    }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        await press(page, '#shadow-panel-close');
        await expect(page.locator('#shadow-panel-close')).toHaveCount(0);
        await page.evaluate(() => {
            (window as unknown as { answerShadow: () => void }).answerShadow();
        });
        await expect(page.locator('#shadow-panel-open')).toBeFocused();
    });

    test('moves focus asked for late, by an id only the page holds, by a component in a shadow root since gone', async ({
        page,
    }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        await press(page, '#shadow-done');
        await expect(page.locator('#shadow-done')).toHaveCount(0);
        await page.evaluate(() => {
            (window as unknown as { answerShadowDone: () => void }).answerShadowDone();
        });
        await expect(page.locator('#shadow-results')).toBeFocused();
    });

    test('moves focus asked for after an await by a component that has since unmounted', async ({
        page,
    }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        await press(page, '#panel-close');
        await expect(page.locator('#panel-close')).toHaveCount(0);
        await expect(page.locator('#panel-open')).toBeFocused();
    });

    test('moves focus with no checkVisibility, as jsdom has none', async ({
        page,
        browserName,
    }) => {
        test.skip(browserName !== 'chromium', 'the method is taken away, which no engine changes');
        const errors: string[] = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.addInitScript(() => {
            delete (Element.prototype as Partial<Element>).checkVisibility;
        });
        await servePage(page, {
            title: 'Focus',
            body:
                '<main><h2 id="heading" tabindex="-1">Filters</h2>' +
                '<div id="part"><button type="button" id="blue">Blue</button></div>' +
                '<div role="toolbar" aria-label="Moves" id="bar">' +
                '<button type="button" id="one">One</button><button type="button" id="two">Two</button></div>' +
                '<form id="rule" novalidate><label for="name">Rule name</label><input id="name" required>' +
                '<button type="submit">Save rule</button></form></main>',
            script: `import { attachForm, attachRoving, keepFocus } from './controls.js';
window.ready = true;
keepFocus(document.querySelector('#part'), 'heading');
attachRoving(document.querySelector('#bar'), { orientation: 'horizontal' });
attachForm(document.querySelector('#rule'));`,
        });
        await page.waitForFunction(() => 'ready' in window);
        expect(await page.evaluate(() => 'checkVisibility' in Element.prototype)).toBe(false);
        expect(errors).toEqual([]);
        // A change beside the focused control reads whether it is still drawn, and leaves it.
        await page.evaluate(() => {
            document.querySelector<HTMLElement>('#blue')?.focus();
            document.querySelector('#part')?.append(document.createElement('p'));
        });
        await settled(page);
        await expect(page.locator('#blue')).toBeFocused();
        await page.evaluate(() => document.querySelector('#blue')?.remove());
        await expect(page.locator('#heading')).toBeFocused();
        await page.locator('#one').focus();
        await page.keyboard.press('ArrowRight');
        await expect(page.locator('#two')).toBeFocused();
        await page.getByRole('button', { name: 'Save rule' }).click();
        await expect(page.getByLabel('Rule name')).toBeFocused();
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        await press(page, '#panel-close');
        await expect(page.locator('#panel-close')).toHaveCount(0);
        await expect(page.locator('#panel-open')).toBeFocused();
        expect(errors).toEqual([]);
    });

    test('moves focus asked for after an await by a component since gone to a link inside an inline svg', async ({
        page,
    }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        await press(page, '#chart-close');
        await expect(page.locator('#chart-close')).toHaveCount(0);
        await expect(page.locator('#chart-open')).toBeFocused();
    });

    test('moves focus to the next row as the row asking for it is removed', async ({ page }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        await press(page, '#row-Ann');
        await expect(page.locator('#row-Ann')).toHaveCount(0);
        await expect(page.locator('#row-Ben')).toBeFocused();
        await press(page, '#row-Cy');
        await expect(page.locator('#row-Ben')).toBeFocused();
    });

    test("focuses a list's heading without scrolling the page as the row asking for it is removed", async ({
        page,
    }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        const row = page.locator('#far-Dee');
        await row.evaluate((element) => {
            element.scrollIntoView({ block: 'center' });
            (element as HTMLElement).focus({ preventScroll: true });
        });
        const before = await page.evaluate(() => window.scrollY);
        expect(await placed(page, '#far-rows')).toBe('above');
        await press(page, '#far-Dee');
        await expect(row).toHaveCount(0);
        await expect(page.locator('#far-rows')).toBeFocused();
        await settled(page);
        expect(await page.evaluate(() => window.scrollY)).toBe(before);
    });

    for (const how of ['await', 'timer', 'transition'] as const)
        test(`moves focus to the next row as the row removed by ${how} asks for it`, async ({
            page,
        }) => {
            await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
            await press(page, `#row-${how}-Ann`);
            await expect(page.locator(`#row-${how}-Ann`)).toHaveCount(0);
            await expect(page.locator(`#row-${how}-Ben`)).toBeFocused();
        });

    test('leaves focus on the next screen where a request comes after its component unmounted', async ({
        page,
    }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        await press(page, '#leave-close');
        await page.locator('#next-screen').focus();
        await page.evaluate(() => {
            (window as unknown as { answerLeave: () => void }).answerLeave();
        });
        await frames(page);
        await expect(page.locator('#next-screen')).toBeFocused();
    });

    test('leaves focus on the next screen for a late request that names that field as where focus was', async ({
        page,
    }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        await press(page, '#named-leave-close');
        await page.locator('#named-next-screen').focus();
        await page.evaluate(() => {
            (window as unknown as { answerNamed: () => void }).answerNamed();
        });
        await frames(page);
        await expect(page.locator('#named-next-screen')).toBeFocused();
    });

    test('focuses a field a view asks for from its own ref as a press first draws it', async ({
        page,
    }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        await press(page, '#open-view');
        await expect(page.locator('#first-field')).toBeFocused();
    });

    test('lands a request whose transition an urgent update overtook, where focus fell with its component', async ({
        page,
    }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        await press(page, '#owner-ask');
        // Later, in a task of its own, while the transition still waits.
        await run(page, 'dropOwner');
        await expect(page.locator('#owner-ask')).toHaveCount(0);
        await expect(page.locator('#owner-target')).toBeFocused();
    });

    test('leaves a field the visitor moved to for a request whose transition was overtaken', async ({
        page,
    }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        await press(page, '#owner-ask');
        await page.locator('#owner-field').focus();
        await run(page, 'dropOwner');
        await expect(page.locator('#owner-ask')).toHaveCount(0);
        await frames(page);
        await expect(page.locator('#owner-field')).toBeFocused();
    });

    test('lands an overtaken request before its transition draws the target, on its fallback', async ({
        page,
    }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        await press(page, '#drawn-ask');
        await run(page, 'dropOwner');
        await expect(page.locator('#drawn-ask')).toHaveCount(0);
        await expect(page.locator('#owner-fallback')).toBeFocused();
    });

    test('lands a request whose component an Activity hides in the same press', async ({
        page,
    }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        await press(page, '#hide-ask');
        await expect(page.locator('#hide-ask')).toBeHidden();
        await expect(page.locator('#owner-target')).toBeFocused();
    });

    test('lands a waiting request whose component an Activity hides later, unless focus moved', async ({
        page,
    }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        await press(page, '#hidden-ask');
        await run(page, 'hideOwner');
        await expect(page.locator('#hidden-ask')).toBeHidden();
        await expect(page.locator('#owner-target')).toBeFocused();
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        await press(page, '#hidden-ask');
        await page.locator('#owner-field').focus();
        await run(page, 'hideOwner');
        await expect(page.locator('#hidden-ask')).toBeHidden();
        await frames(page);
        await expect(page.locator('#owner-field')).toBeFocused();
    });

    test('holds a request whose target an Activity hides with its component, and lands it once shown', async ({
        page,
    }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        await run(page, 'hideOwner');
        await expect(page.locator('#hidden-ask')).toBeHidden();
        await run(page, 'askHidden');
        await frames(page);
        expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
        await run(page, 'showOwner');
        await expect(page.locator('#hidden-ask')).toBeVisible();
        await expect(page.locator('#hidden-target')).toBeFocused();
    });

    test('lands a request made in one commit whose component the next commit takes away', async ({
        page,
    }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        await press(page, '#brisk-ask');
        await expect(page.locator('#brisk-ask')).toHaveCount(0);
        await expect(page.locator('#brisk-target')).toBeFocused();
    });

    test('focuses the last of two requests made in one frame', async ({ page }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        await page.locator('#remove-Ann').focus();
        await page.evaluate(() => {
            (window as unknown as { focusTwice: () => void }).focusTwice();
        });
        await expect(page.locator('#next')).toBeFocused();
    });

    test("focuses a view's heading as a press draws it, but not over a field the view focuses itself", async ({
        page,
    }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        await page.locator('#show-scores').click();
        await expect(page.locator('#scores')).toBeFocused();
        await page.locator('#show-search').click();
        await settled(page);
        await expect(page.locator('#query')).toBeFocused();
    });

    test('keeps focus on each tab as the arrow keys move along a row whose views take focus on arrival', async ({
        page,
    }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        // A press that brings no view of its own first, so one is the visitor's last press.
        await page.locator('#show-brief').click();
        await page.locator('#mode-number').focus();
        await page.keyboard.press('ArrowRight');
        await expect(page.locator('#view-cards')).toBeVisible();
        await settled(page);
        await expect(page.locator('#mode-cards')).toBeFocused();
        await page.keyboard.press('ArrowLeft');
        await expect(page.locator('#view-number')).toBeVisible();
        await settled(page);
        await expect(page.locator('#mode-number')).toBeFocused();
    });

    test('keeps focus on a tab chosen by a press or by Enter', async ({ page }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        await page.locator('#mode-cards').click();
        await expect(page.locator('#view-cards')).toBeVisible();
        await settled(page);
        await expect(page.locator('#mode-cards')).toBeFocused();
        await page.locator('#mode-number').focus();
        await page.keyboard.press('Enter');
        await expect(page.locator('#view-number')).toBeVisible();
        await settled(page);
        await expect(page.locator('#mode-number')).toBeFocused();
    });

    test('leaves focus where Tab put it for a view first drawn after the visitor only tabbed', async ({
        page,
        browserName,
    }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        await page.keyboard.press(tabKey(browserName));
        await expect(page.locator('#remove-Ann')).toBeFocused();
        await page.evaluate(() => {
            (window as unknown as { showLate: () => void }).showLate();
        });
        await expect(page.locator('#late')).toBeVisible();
        await settled(page);
        await expect(page.locator('#remove-Ann')).toBeFocused();
    });

    test('leaves focus in a field typed in after a press for a view drawn late', async ({
        page,
    }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        await page.locator('#show-brief').click();
        await page.locator('#late-query').click();
        await page.keyboard.type('Sky');
        await page.evaluate(() => {
            (window as unknown as { showLate: () => void }).showLate();
        });
        await expect(page.locator('#late')).toBeVisible();
        await settled(page);
        await expect(page.locator('#late-query')).toBeFocused();
    });

    test('leaves focus for a view first drawn after a press on a control that is off', async ({
        page,
    }) => {
        await stillClock(page.clock);
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        await press(page, '#off');
        await page.evaluate(() => {
            (window as unknown as { showLate: () => void }).showLate();
        });
        await expect(page.locator('#late')).toBeVisible();
        await page.clock.runFor(100);
        await expect(page.locator('#off')).toBeFocused();
    });

    test('leaves focus for a view a press brought only after the press had long passed', async ({
        page,
    }) => {
        await stillClock(page.clock);
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        // The view this press brings leaves at once, so the press is handed back and waits.
        await press(page, '#show-brief');
        await page.clock.runFor(6000);
        await page.evaluate(() => {
            (window as unknown as { showLate: () => void }).showLate();
        });
        await expect(page.locator('#late')).toBeVisible();
        await page.clock.runFor(100);
        await expect(page.locator('#show-brief')).toBeFocused();
    });

    test("focuses a view's own heading as its key changes over a section first drawn for the same press, and spends the press", async ({
        page,
    }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        await page.locator('#next').click();
        await expect(page.locator('#round')).toHaveText('Round 2');
        await expect(page.locator('#round')).toBeFocused();
        await page.evaluate(() => {
            (window as unknown as { showLate: () => void }).showLate();
        });
        await expect(page.locator('#late')).toBeVisible();
        await settled(page);
        await expect(page.locator('#round')).toBeFocused();
    });

    test("focuses a view's heading when a script's click changes its key", async ({ page }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        await page.locator('#next').focus();
        await page.evaluate(() => {
            document.querySelector<HTMLButtonElement>('#next')?.click();
        });
        await expect(page.locator('#round')).toHaveText('Round 2');
        await expect(page.locator('#round')).toBeFocused();
    });

    test('moves nothing for a view gone in the frame it arrived in', async ({ page }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        await press(page, '#show-brief');
        await settled(page);
        await expect(page.locator('#brief')).toHaveCount(0);
        await expect(page.locator('#show-brief')).toBeFocused();
    });

    test("focuses a view's own heading over a section of it brought by the same press", async ({
        page,
    }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        await page.locator('#start').click();
        await expect(page.locator('#game')).toBeFocused();
    });

    for (const asking of ['a request after the draw', "a view's arrival"] as const)
        test(`leaves focus where a visitor moved it between two controls of a frame, after ${asking} asked from the first`, async ({
            page,
        }) => {
            await stillClock(page.clock);
            await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
            const inner = page.frameLocator('iframe[title="Moves"]');
            await expect(inner.locator('#frame-b')).toBeAttached();
            await inner.locator('#frame-a').focus();
            // A press on the first control, heard since a piece is attached in the frame, so the
            // view's arrival asks and only the landing's own check can leave focus where it moves.
            if (asking === "a view's arrival") {
                await expect(page.locator('iframe[title="Moves"]')).toHaveAttribute(
                    'data-held',
                    ''
                );
                await page.keyboard.press('Enter');
            }
            await page.evaluate((how) => {
                const asks = window as unknown as {
                    askFromFrame: () => void;
                    nextFrameRound: () => void;
                };
                if (how === 'a request after the draw') asks.askFromFrame();
                else asks.nextFrameRound();
            }, asking);
            // The render and its effects run on React's own scheduler, which the still clock
            // leaves alone, while the frame the request waits for is held.
            await expect(page.locator('#frame-round')).toHaveText(
                asking === "a view's arrival" ? 'Frame round 2' : 'Frame round 1'
            );
            await page.evaluate(() => new Promise((done) => queueMicrotask(() => done(null))));
            await inner.locator('#frame-b').focus();
            await page.clock.runFor(100);
            await expect(page.locator('#frame-target')).not.toBeFocused();
            await expect(page.locator('#frame-round')).not.toBeFocused();
            await expect(inner.locator('#frame-b')).toBeFocused();
        });

    /** Draws the page with the clock still, so a load's wait and the arrival's frame run on it. */
    const openStill = async (page: Page) => {
        await stillClock(page.clock);
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
    };

    /**
     * Runs a load's wait on the still clock, waits for the view given to mark the key it asked
     * for, since React draws on its own scheduler, then runs the arrival's frame.
     */
    const arrive = async (page: Page, view: string, key: string, wait = 1000) => {
        await page.clock.runFor(wait);
        await expect(page.locator(view)).toHaveAttribute('data-asked', key);
        await page.clock.runFor(100);
    };

    /** The element that has focus, as a selector, the page's body where nothing has. */
    const focused = (page: Page) =>
        page.evaluate(() => {
            const { activeElement } = document;
            return activeElement?.id ? `#${activeElement.id}` : 'body';
        });

    /** A file to choose, by the chooser a press on a file field opens. */
    const choose = async (page: Page, field: string) => {
        const chooser = page.waitForEvent('filechooser');
        await page.locator(field).click();
        await (
            await chooser
        ).setFiles({
            name: 'list.csv',
            mimeType: 'text/csv',
            buffer: Buffer.from('Ana,12\n'),
        });
    };

    for (const how of ['click', 'key'] as const)
        test(`leaves focus where the visitor moved it by ${how} while the view a press asked for loaded`, async ({
            page,
            browserName,
        }) => {
            await openStill(page);
            await press(page, '#load');
            let moved = '#filter';
            if (how === 'click') {
                await page.locator('#filter').click();
                // Safari gives a clicked checkbox no focus, so focus stays where the click left it.
                moved = await focused(page);
            } else {
                await page.keyboard.press(tabKey(browserName));
                await expect(page.locator('#filter')).toBeFocused();
                await page.keyboard.press(' ');
            }
            await expect(page.locator('#filter')).toBeChecked();
            await arrive(page, '#loads', '1');
            await expect(page.locator('#answer')).not.toBeFocused();
            await expect(page.locator(moved)).toBeFocused();
        });

    test('focuses the heading of the view a press asked for once it loads, with focus still on the control pressed', async ({
        page,
    }) => {
        await openStill(page);
        await press(page, '#load');
        await arrive(page, '#loads', '1');
        await expect(page.locator('#answer')).toBeFocused();
    });

    test('leaves focus where a script moved it with no input while the view a press asked for loaded', async ({
        page,
    }) => {
        await openStill(page);
        await press(page, '#load');
        await page.evaluate(() => {
            document.querySelector<HTMLElement>('#filter')?.focus();
        });
        await arrive(page, '#loads', '1');
        await expect(page.locator('#answer')).not.toBeFocused();
        await expect(page.locator('#filter')).toBeFocused();
    });

    test('focuses the heading of the view a press asked for once it loads, where the load removed the control pressed', async ({
        page,
    }) => {
        await openStill(page);
        await press(page, '#load-gone');
        await arrive(page, '#gone-loads', '1');
        await expect(page.locator('#load-gone')).toHaveCount(0);
        await expect(page.locator('#gone-answer')).toBeFocused();
    });

    test('leaves focus on the control pressed for a key that changes past five seconds after the press', async ({
        page,
    }) => {
        await openStill(page);
        await press(page, '#hold');
        await page.clock.runFor(6000);
        await run(page, 'answerNow');
        await arrive(page, '#loads', '1', 0);
        await expect(page.locator('#answer')).not.toBeFocused();
        await expect(page.locator('#hold')).toBeFocused();
    });

    test('moves no focus from the body for a key that changes past five seconds after a press on a control still on the page', async ({
        page,
    }) => {
        await openStill(page);
        await press(page, '#hold');
        await page.evaluate(() => {
            document.querySelector<HTMLElement>('#hold')?.blur();
        });
        await page.clock.runFor(6000);
        await run(page, 'answerNow');
        await arrive(page, '#loads', '1', 0);
        await expect(page.locator('#answer')).not.toBeFocused();
        expect(await focused(page)).toBe('body');
    });

    test('moves no focus for a key a timer changes with no press standing', async ({ page }) => {
        await openStill(page);
        await expect(page.locator('#answer')).toBeAttached();
        await run(page, 'answerLater');
        await arrive(page, '#loads', '1');
        await expect(page.locator('#answer')).not.toBeFocused();
        expect(await focused(page)).toBe('body');
    });

    for (const how of ['key', 'click'] as const)
        test(`moves no focus from the body for a view a poll draws long after a press by ${how} removed its control`, async ({
            page,
        }) => {
            await openStill(page);
            if (how === 'key') await press(page, '#delete-row');
            else await page.locator('#delete-row').click();
            await expect(page.locator('#delete-row')).toHaveCount(0);
            expect(await focused(page)).toBe('body');
            await page.clock.runFor(6000);
            await run(page, 'noticeLater');
            await arrive(page, '#notice-view', 'notice');
            await expect(page.locator('#notice')).not.toBeFocused();
            expect(await focused(page)).toBe('body');
            await run(page, 'answerLater');
            await arrive(page, '#loads', '1');
            await expect(page.locator('#answer')).not.toBeFocused();
            expect(await focused(page)).toBe('body');
        });

    for (const [wait, lands] of [
        [1000, true],
        [6000, false],
    ] as const)
        test(`${lands ? 'focuses' : 'moves no focus to'} the view a press brings ${String(wait / 1000)} seconds after its control left for a status line`, async ({
            page,
        }) => {
            await openStill(page);
            await page.evaluate((delay) => {
                (window as unknown as { searchDelay: number }).searchDelay = delay;
            }, wait);
            await press(page, '#send');
            await expect(page.locator('#send')).toHaveCount(0);
            await arrive(page, '#sent-view', 'sent', wait);
            if (lands) await expect(page.locator('#sent')).toBeFocused();
            else expect(await focused(page)).toBe('body');
        });

    test("focuses the view a file chosen in a frame brings as it removes the field, with focus left on the frame's body", async ({
        page,
    }) => {
        await openStill(page);
        await expect(page.locator('iframe[title="Upload"]')).toHaveAttribute('data-held', '');
        await choose(page, 'iframe[title="Upload"] >> internal:control=enter-frame >> #frame-list');
        await arrive(page, '#frame-file-view', 'frame-file', 6000);
        await expect(
            page.frameLocator('iframe[title="Upload"]').locator('#frame-list')
        ).toHaveCount(0);
        await expect(page.locator('#frame-file')).toBeFocused();
    });

    test('focuses results drawn in place of a loading view that a Continue in an overlay frame drew as it removed the frame', async ({
        page,
    }) => {
        await openStill(page);
        await expect(page.locator('iframe[title="Overlay"]')).toHaveAttribute('data-held', '');
        await page.frameLocator('iframe[title="Overlay"]').locator('#continue').click();
        await expect(page.locator('#loading-overlay')).toBeVisible();
        await expect(page.locator('iframe[title="Overlay"]')).toHaveCount(0);
        await page.clock.runFor(100);
        await expect(page.locator('#loading-overlay')).toBeFocused();
        await arrive(page, '#results-overlay-view', 'results-overlay');
        await expect(page.locator('#results-overlay')).toBeFocused();
    });

    test('moves no focus for the view a file chosen in a field that is off brings as it removes the field', async ({
        page,
    }) => {
        await openStill(page);
        // Set by the page, since a pointer cannot press a control that is off.
        await page.locator('#off-field').evaluate((field: HTMLInputElement) => {
            const dataTransfer = new DataTransfer();
            dataTransfer.items.add(new File(['Ana,12\n'], 'list.csv', { type: 'text/csv' }));
            field.files = dataTransfer.files;
            field.dispatchEvent(new Event('change', { bubbles: true }));
        });
        await arrive(page, '#off-file-view', 'off-file', 0);
        await expect(page.locator('#off-field')).toHaveCount(0);
        expect(await focused(page)).not.toBe('#off-file');
    });

    for (const [on, where] of [
        ['#off-drop', 'a drop zone that is off'],
        ['#off-drop-words', 'the words of a drop zone that is off'],
    ] as const)
        test(`moves no focus for the view files dropped on ${where} bring`, async ({ page }) => {
            await openStill(page);
            await page.locator(on).evaluate((zone) => {
                const dataTransfer = new DataTransfer();
                dataTransfer.items.add(new File(['Ana,12\n'], 'list.csv', { type: 'text/csv' }));
                zone.dispatchEvent(
                    new DragEvent('drop', {
                        dataTransfer,
                        bubbles: true,
                        cancelable: true,
                        composed: true,
                    })
                );
            });
            await arrive(page, '#off-dropped-view', 'off-dropped', 0);
            expect(await focused(page)).not.toBe('#off-dropped');
        });

    test('leaves focus in an editable area a picture is dropped into as the view the drop draws arrives', async ({
        page,
    }) => {
        await openStill(page);
        await page.locator('#editor').focus();
        await page.locator('#editor').evaluate((editor) => {
            const dataTransfer = new DataTransfer();
            dataTransfer.items.add(new File(['GIF89a'], 'photo.gif', { type: 'image/gif' }));
            editor.dispatchEvent(
                new DragEvent('drop', {
                    dataTransfer,
                    bubbles: true,
                    cancelable: true,
                    composed: true,
                })
            );
        });
        await arrive(page, '#editor-dropped-view', 'editor-dropped', 0);
        await expect(page.locator('#editor')).toBeFocused();
    });

    test('leaves focus on the control pressed as a picture dropped into an editable area meanwhile draws a view, and as the view the press asked for loads', async ({
        page,
    }) => {
        await openStill(page);
        await page.evaluate(() => {
            (window as unknown as { searchDelay: number }).searchDelay = 2000;
        });
        await press(page, '#load');
        // Sent by the page, so focus stays on the control pressed as the picture is dropped.
        await page.locator('#editor').evaluate((editor) => {
            const dataTransfer = new DataTransfer();
            dataTransfer.items.add(new File(['GIF89a'], 'photo.gif', { type: 'image/gif' }));
            editor.dispatchEvent(
                new DragEvent('drop', {
                    dataTransfer,
                    bubbles: true,
                    cancelable: true,
                    composed: true,
                })
            );
        });
        await arrive(page, '#editor-dropped-view', 'editor-dropped', 0);
        await arrive(page, '#loads', '1', 2000);
        await expect(page.locator('#answer')).not.toBeFocused();
        await expect(page.locator('#load')).toBeFocused();
    });

    test('focuses the summary a form sent by a file chosen in its field brings beside the form', async ({
        page,
    }) => {
        await openStill(page);
        await page.locator('#sent-file').focus();
        await page.locator('#sent-file').setInputFiles({
            name: 'photo.gif',
            mimeType: 'image/gif',
            buffer: Buffer.from('GIF89a'),
        });
        await arrive(page, '#file-sent-view', 'file-sent');
        await expect(page.locator('#sent-file')).toBeAttached();
        await expect(page.locator('#file-sent')).toBeFocused();
    });

    test('focuses the view a form sent by Enter from its text field brings as it replaces the form, past five seconds', async ({
        page,
    }) => {
        await openStill(page);
        await page.evaluate(() => {
            (window as unknown as { searchDelay: number }).searchDelay = 6000;
        });
        await press(page, '#sent-name');
        await arrive(page, '#form-sent-view', 'form-sent', 6000);
        await expect(page.locator('#sent-name')).toHaveCount(0);
        await expect(page.locator('#form-sent')).toBeFocused();
    });

    test('focuses the view a press on the icon inside a button brings as it replaces the button, past five seconds', async ({
        page,
    }) => {
        await openStill(page);
        await page.evaluate(() => {
            (window as unknown as { searchDelay: number }).searchDelay = 6000;
        });
        await page.locator('#icon-send svg').click();
        await arrive(page, '#icon-sent-view', 'icon-sent', 6000);
        await expect(page.locator('#icon-send')).toHaveCount(0);
        await expect(page.locator('#icon-sent')).toBeFocused();
    });

    test('moves no focus for the view a file chosen in a field that stays brings', async ({
        page,
    }) => {
        await openStill(page);
        await choose(page, '#file-stay');
        await arrive(page, '#file-stayed-view', 'file-stayed', 0);
        await expect(page.locator('#file-stayed')).not.toBeFocused();
        await expect(page.locator('#file-stay')).toBeAttached();
    });

    test('focuses the heading of the view a file chosen brings as it removes the field, past five seconds', async ({
        page,
    }) => {
        await openStill(page);
        await choose(page, '#file-leave');
        await arrive(page, '#file-gone-view', 'file-gone', 6000);
        await expect(page.locator('#file-leave')).toHaveCount(0);
        await expect(page.locator('#file-gone')).toBeFocused();
    });

    test('focuses the heading of the view files dropped on a drop zone bring', async ({ page }) => {
        await openStill(page);
        await page.locator('#drop').evaluate((zone) => {
            const dataTransfer = new DataTransfer();
            dataTransfer.items.add(new File(['Ana,12\n'], 'list.csv', { type: 'text/csv' }));
            zone.dispatchEvent(
                new DragEvent('drop', {
                    dataTransfer,
                    bubbles: true,
                    cancelable: true,
                    composed: true,
                })
            );
        });
        await arrive(page, '#dropped-view', 'dropped', 0);
        await expect(page.locator('#dropped')).toBeFocused();
    });

    test('moves no focus for the view a choice in a select brings, by key or by pointer, after a press', async ({
        page,
    }) => {
        await openStill(page);
        await press(page, '#choose-first');
        await page.locator('#fruit').focus();
        await page.keyboard.press('b');
        await expect(page.locator('#fruit')).toHaveValue('bananas');
        await arrive(page, '#fruit-chosen-view', 'fruit-chosen', 0);
        await expect(page.locator('#fruit-chosen')).not.toBeFocused();
        await expect(page.locator('#fruit')).toBeFocused();
        await openStill(page);
        await press(page, '#choose-first');
        await page.locator('#fruit').click();
        await page.locator('#fruit').selectOption('bananas');
        await arrive(page, '#fruit-chosen-view', 'fruit-chosen', 0);
        await expect(page.locator('#fruit-chosen')).not.toBeFocused();
    });

    test('moves no focus for the view a choice in a set of radios brings by the arrow keys, after a press', async ({
        page,
    }) => {
        await openStill(page);
        await press(page, '#choose-first');
        await page.locator('#size-small').focus();
        await page.keyboard.press('ArrowDown');
        await expect(page.locator('#size-large')).toBeChecked();
        await arrive(page, '#size-chosen-view', 'size-chosen', 0);
        await expect(page.locator('#size-chosen')).not.toBeFocused();
        await expect(page.locator('#size-large')).toBeFocused();
    });

    for (const wait of [1000, 6000])
        test(`focuses the results drawn again in place of the loading view a press drew, ${String(wait / 1000)} seconds after`, async ({
            page,
        }) => {
            await openStill(page);
            await page.evaluate((delay) => {
                (window as unknown as { searchDelay: number }).searchDelay = delay;
            }, wait);
            await press(page, '#search');
            await expect(page.locator('#loading')).toBeVisible();
            await page.clock.runFor(100);
            await expect(page.locator('#loading')).toBeFocused();
            await arrive(page, '#search-results', 'true', wait);
            await expect(page.locator('#results')).toBeFocused();
        });

    test('focuses results drawn for the first time in place of the loading view a press drew', async ({
        page,
    }) => {
        await openStill(page);
        await press(page, '#search-fresh');
        await expect(page.locator('#loading-fresh')).toBeVisible();
        await page.clock.runFor(100);
        await expect(page.locator('#loading-fresh')).toBeFocused();
        await arrive(page, '#results-fresh-view', 'results-fresh');
        await expect(page.locator('#results-fresh')).toBeFocused();
    });

    for (const how of ['click', 'key'] as const)
        test(`leaves focus where the visitor moved it by ${how} after the loading view took it, as the results arrive`, async ({
            page,
            browserName,
        }) => {
            await openStill(page);
            await press(page, '#search');
            await expect(page.locator('#loading')).toBeVisible();
            await page.clock.runFor(100);
            await expect(page.locator('#loading')).toBeFocused();
            if (how === 'click') await page.locator('#search-filter').click();
            else await page.keyboard.press(tabKey(browserName));
            const moved = await focused(page);
            await arrive(page, '#search-results', 'true');
            await expect(page.locator('#results')).not.toBeFocused();
            await expect(page.locator(moved)).toBeFocused();
        });

    test("leaves focus on a panel's heading as a section in it loads and changes its key", async ({
        page,
    }) => {
        await openStill(page);
        await press(page, '#open-product');
        await expect(page.locator('#stock-panel')).toBeVisible();
        await page.clock.runFor(100);
        await expect(page.locator('#stock-panel')).toBeFocused();
        await arrive(page, '#stock', '3');
        await expect(page.locator('#stock-heading')).not.toBeFocused();
        await expect(page.locator('#stock-panel')).toBeFocused();
    });

    test('leaves focus on a loading view that stays on the page as results arrive beside it', async ({
        page,
    }) => {
        await openStill(page);
        await press(page, '#search-stays');
        await expect(page.locator('#loading-stays')).toBeVisible();
        await page.clock.runFor(100);
        await expect(page.locator('#loading-stays')).toBeFocused();
        await arrive(page, '#search-beside', '1');
        await expect(page.locator('#results-beside')).not.toBeFocused();
        await expect(page.locator('#loading-stays')).toBeFocused();
    });

    test('moves no focus from the body for a key a timer changes long after an error replaced the loading view', async ({
        page,
    }) => {
        await openStill(page);
        await press(page, '#search-error');
        await expect(page.locator('#loading-error')).toBeVisible();
        await page.clock.runFor(100);
        await expect(page.locator('#loading-error')).toBeFocused();
        await page.clock.runFor(1000);
        await expect(page.locator('#search-failed')).toBeVisible();
        expect(await focused(page)).toBe('body');
        await page.clock.runFor(6000);
        await run(page, 'answerLater');
        await arrive(page, '#loads', '1');
        await expect(page.locator('#answer')).not.toBeFocused();
        expect(await focused(page)).toBe('body');
    });

    test('focuses the heading of a place kept in the address as Back and then Forward change it', async ({
        page,
        browserName,
    }) => {
        await openStill(page);
        await press(page, '#next-place');
        await arrive(page, '#place-view', '2', 0);
        await expect(page.locator('#place')).toBeFocused();
        await page.keyboard.press(tabKey(browserName));
        await expect(page.locator('#place')).not.toBeFocused();
        // The key the browser goes back by, which the page hears before the traversal.
        await page.evaluate(() => {
            const at = document.activeElement ?? document.body;
            at.dispatchEvent(
                new KeyboardEvent('keydown', { key: 'ArrowLeft', altKey: true, bubbles: true })
            );
        });
        await page.goBack();
        await arrive(page, '#place-view', '1', 0);
        await expect(page.locator('#place')).toBeFocused();
        await page.keyboard.press(tabKey(browserName));
        await expect(page.locator('#place')).not.toBeFocused();
        await page.goForward();
        await arrive(page, '#place-view', '2', 0);
        await expect(page.locator('#place')).toBeFocused();
    });

    test('moves no focus for a view Back draws for the first time', async ({
        page,
        browserName,
    }) => {
        await openStill(page);
        await press(page, '#show-place');
        await arrive(page, '#shown-view', 'shown', 0);
        await expect(page.locator('#shown')).toBeFocused();
        await press(page, '#hide-place');
        await expect(page.locator('#shown')).toHaveCount(0);
        await page.keyboard.press(tabKey(browserName));
        const moved = await focused(page);
        await page.goBack();
        await arrive(page, '#shown-view', 'shown', 0);
        await expect(page.locator('#shown')).not.toBeFocused();
        await expect(page.locator(moved)).toBeFocused();
    });

    for (const [control, how] of [
        ['#back-place', 'history.back()'],
        ['#navigation-back-place', 'navigation.back()'],
    ] as const)
        test(`focuses a view a page's own Back control draws for the first time, going back by ${how}`, async ({
            page,
        }) => {
            await openStill(page);
            await press(page, '#show-place');
            await arrive(page, '#shown-view', 'shown', 0);
            await press(page, '#hide-place');
            await expect(page.locator('#shown')).toHaveCount(0);
            await press(page, control);
            await arrive(page, '#shown-view', 'shown', 0);
            await expect(page.locator('#shown')).toBeFocused();
        });

    test("moves no focus for a view a page's own Back control draws for the first time where it goes back after a moment", async ({
        page,
    }) => {
        await openStill(page);
        await press(page, '#show-place');
        await arrive(page, '#shown-view', 'shown', 0);
        await press(page, '#hide-place');
        await expect(page.locator('#shown')).toHaveCount(0);
        await press(page, '#late-back-place');
        await page.clock.runFor(300);
        await arrive(page, '#shown-view', 'shown', 0);
        await expect(page.locator('#shown')).not.toBeFocused();
        await expect(page.locator('#late-back-place')).toBeFocused();
    });

    test('moves no focus for a view Back draws for the first time a second after a press that drew nothing', async ({
        page,
    }) => {
        await openStill(page);
        await press(page, '#show-place');
        await arrive(page, '#shown-view', 'shown', 0);
        await press(page, '#hide-place');
        await expect(page.locator('#shown')).toHaveCount(0);
        await page.clock.runFor(1000);
        await page.goBack();
        await arrive(page, '#shown-view', 'shown', 0);
        await expect(page.locator('#shown')).not.toBeFocused();
        await expect(page.locator('#hide-place')).toBeFocused();
    });

    for (const [wait, lands] of [
        [1000, true],
        [6000, false],
    ] as const)
        test(`${lands ? 'focuses' : 'moves no focus for'} a key what Back fetches changes ${wait === 1000 ? 'a second' : 'six seconds'} after a Back that drew no view that asks`, async ({
            page,
            browserName,
        }) => {
            await openStill(page);
            await page.evaluate((delay) => {
                (window as unknown as { searchDelay: number }).searchDelay = delay;
            }, wait);
            await press(page, '#quiet-place');
            await page.keyboard.press(`Shift+${tabKey(browserName)}`);
            const moved = await focused(page);
            await page.goBack();
            await arrive(page, '#fetched-view', '1', wait);
            if (lands) await expect(page.locator('#fetched')).toBeFocused();
            else {
                await expect(page.locator('#fetched')).not.toBeFocused();
                await expect(page.locator(moved)).toBeFocused();
            }
        });

    test('takes nothing for a view first drawn within five seconds after the loading view that took focus left with nothing in its place', async ({
        page,
    }) => {
        await openStill(page);
        await press(page, '#search-gone');
        await expect(page.locator('#loading-gone')).toBeVisible();
        await page.clock.runFor(100);
        await expect(page.locator('#loading-gone')).toBeFocused();
        await page.clock.runFor(1000);
        await expect(page.locator('#loading-gone')).toHaveCount(0);
        await run(page, 'showAfterGone');
        await arrive(page, '#after-gone-view', 'after-gone', 0);
        await expect(page.locator('#after-gone')).not.toBeFocused();
        expect(await focused(page)).toBe('body');
    });

    for (const how of ['a link', 'a button that sets it'] as const)
        test(`focuses the view a router in the address's fragment draws as ${how} goes to its route`, async ({
            page,
        }) => {
            await openStill(page);
            const [control, view] =
                how === 'a link' ? ['#hash-link', 'hash-second'] : ['#hash-button', 'hash-third'];
            await press(page, control);
            await arrive(page, `#${view}-view`, view, 0);
            await expect(page.locator(`#${view}`)).toBeFocused();
        });

    test('focuses the heading whose key Back changes, over a view Back draws for the first time above it', async ({
        page,
        browserName,
    }) => {
        await openStill(page);
        await expect(page.locator('#pair-above')).toBeAttached();
        await press(page, '#next-pair');
        await arrive(page, '#pair-view', '1', 0);
        await expect(page.locator('#pair')).toBeFocused();
        await expect(page.locator('#pair-above')).toHaveCount(0);
        await page.keyboard.press(tabKey(browserName));
        await expect(page.locator('#pair')).not.toBeFocused();
        await page.goBack();
        await arrive(page, '#pair-view', '0', 0);
        await expect(page.locator('#pair-above')).toBeAttached();
        await expect(page.locator('#pair-above')).not.toBeFocused();
        await expect(page.locator('#pair')).toBeFocused();
    });

    test('keeps the press of a button that takes longer than a moment to set the fragment', async ({
        page,
    }) => {
        await servePage(page, { title: 'Focus', body: '<div id="root"></div>', script: app });
        await expect(page.locator('#slow-hash')).toBeAttached();
        await press(page, '#slow-hash');
        await expect(page.locator('#hash-slow')).toBeFocused();
    });

    test('moves no focus for a fragment a page script sets with no input', async ({ page }) => {
        await openStill(page);
        await page.locator('#spy-other').focus();
        await run(page, 'spyHash');
        await arrive(page, '#spy-view', '#/spy', 0);
        await expect(page.locator('#spy-other')).toBeFocused();
    });

    test('keeps a press standing through a fragment a page script sets as its view loads', async ({
        page,
    }) => {
        await openStill(page);
        await press(page, '#spy-load');
        await page.clock.runFor(500);
        await run(page, 'markHash');
        await arrive(page, '#spy-loaded-view', 'spy-loaded', 500);
        await expect(page.locator('#spy-loaded')).toBeFocused();
    });

    test('focuses the heading Back changes in a transition that commits after a frame', async ({
        page,
        browserName,
    }) => {
        await openStill(page);
        await press(page, '#next-tplace');
        await arrive(page, '#tplace-view', '2', 0);
        await expect(page.locator('#tplace')).toBeFocused();
        await page.keyboard.press(tabKey(browserName));
        await expect(page.locator('#tplace')).not.toBeFocused();
        await page.goBack();
        await arrive(page, '#tplace-view', '1', 100);
        await expect(page.locator('#tplace')).toBeFocused();
    });

    test('focuses the place a data router draws past five seconds after Back, whose drawing removes the link focus was on', async ({
        page,
    }) => {
        await openStill(page);
        await press(page, '#dplace-link');
        await arrive(page, '#dplace-view', '2');
        await press(page, '#dplace-link');
        await arrive(page, '#dplace-view', '3');
        await expect(page.locator('#dplace')).toBeFocused();
        await page.locator('#dplace-link').focus();
        await page.evaluate(() => {
            (window as unknown as { searchDelay: number }).searchDelay = 6000;
        });
        await page.goBack();
        await arrive(page, '#dplace-view', '2', 6000);
        await expect(page.locator('#dplace')).toBeFocused();
    });

    test('moves no focus for Back without the Navigation API, and raises no error', async ({
        page,
        browserName,
    }) => {
        const errors: string[] = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await page.addInitScript(() => {
            Object.defineProperty(window, 'navigation', { value: undefined });
        });
        await openStill(page);
        await press(page, '#next-place');
        await arrive(page, '#place-view', '2', 0);
        await page.keyboard.press(tabKey(browserName));
        const moved = await focused(page);
        await page.goBack();
        await arrive(page, '#place-view', '1', 0);
        await expect(page.locator(moved)).toBeFocused();
        expect(errors).toEqual([]);
    });

    test('moves no focus for what Back fetches once the heading Back changed took focus', async ({
        page,
        browserName,
    }) => {
        await openStill(page);
        await press(page, '#next-place');
        await arrive(page, '#place-view', '2', 0);
        await page.keyboard.press(tabKey(browserName));
        await page.goBack();
        await arrive(page, '#place-view', '1', 0);
        await expect(page.locator('#place')).toBeFocused();
        await arrive(page, '#fetched-view', '1');
        await expect(page.locator('#place')).toBeFocused();
    });

    test('moves no focus for what Back fetches after a view Back draws for the first time', async ({
        page,
        browserName,
    }) => {
        await openStill(page);
        await press(page, '#show-place');
        await arrive(page, '#shown-view', 'shown', 0);
        await press(page, '#hide-place');
        await page.keyboard.press(tabKey(browserName));
        const moved = await focused(page);
        await page.goBack();
        await arrive(page, '#shown-view', 'shown', 0);
        await arrive(page, '#fetched-view', '1');
        await expect(page.locator(moved)).toBeFocused();
    });

    test('adds no listener however often a view is drawn before any press', async ({ page }) => {
        await openCounted(page, {
            clock: false,
            ready: false,
            title: 'Focus',
            body: '<div id="root"></div>',
            script: app,
        });
        await expect(page.locator('#again')).toHaveAttribute('data-count', '0');
        const everywhere = '[window, document, ...document.querySelectorAll("*")]';
        const before = await listenersOn(page, everywhere);
        await page.evaluate(() => {
            (window as unknown as { drawAgain: () => void }).drawAgain();
        });
        await expect(page.locator('#again')).toHaveAttribute('data-count', '20');
        expect(await listenersOn(page, everywhere)).toBe(before);
    });
});

for (const editor of ['an editable body', 'a body in design mode'] as const) {
    test(`leaves focus a visitor put in a frame's editor with ${editor}, as a request lands`, async ({
        page,
    }) => {
        await servePage(page, {
            title: 'Focus',
            body:
                '<button type="button" id="start">Start</button><button type="button" id="target">Target</button>' +
                '<iframe title="Notes" srcdoc="<p>Ana dealt.</p>"></iframe>',
            script: `import { moveFocus } from './controls.js';
window.moveFocus = moveFocus;
const frame = document.querySelector('iframe');
if (frame.contentDocument?.readyState !== 'complete' || !frame.contentDocument.querySelector('p'))
    await new Promise((loaded) => frame.addEventListener('load', loaded, { once: true }));
if (${String(editor === 'a body in design mode')}) frame.contentDocument.designMode = 'on';
else frame.contentDocument.body.contentEditable = 'true';
window.ready = true;`,
        });
        await page.waitForFunction(() => 'ready' in window);
        await page.locator('#start').focus();
        // The visitor goes on to type in the frame's editor, and a request asked with focus where
        // it was before lands after.
        await page.frameLocator('iframe').locator('body').click();
        await page.evaluate(() => {
            (window as unknown as Mover).moveFocus('target', {
                from: document.querySelector('#start'),
            });
        });
        await settled(page);
        await expect(page.locator('#target')).not.toBeFocused();
        await expect(page.locator('iframe')).toBeFocused();
        await expect(page.frameLocator('iframe').locator('body')).toBeFocused();
    });
}

test("focuses a heading in a frame of the page's origin before the page's heading after the frame, where one press brings both", async ({
    page,
}) => {
    await servePage(page, {
        title: 'Focus',
        body:
            '<button type="button" id="bring">Bring both</button>' +
            '<iframe title="Notes" srcdoc="<h2 id=frame-heading tabindex=-1>The notes</h2>"></iframe>' +
            '<h2 id="page-heading" tabindex="-1">The round</h2>',
        script: `import { focusOnArrival } from './controls.js';
const frame = document.querySelector('iframe');
if (frame.contentDocument?.readyState !== 'complete' || !frame.contentDocument.querySelector('h2'))
    await new Promise((loaded) => frame.addEventListener('load', loaded, { once: true }));
document.querySelector('#bring').addEventListener('click', () => {
    // The page's view is asked first, so only the order the page draws them puts the frame's first.
    focusOnArrival(document.querySelector('#page-heading'), {});
    focusOnArrival(frame.contentDocument.querySelector('#frame-heading'), {});
});
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    await page.locator('#bring').click();
    await expect(page.frameLocator('iframe').locator('#frame-heading')).toBeFocused();
    await expect(page.locator('#page-heading')).not.toBeFocused();
});

/** A page with a target of its own and a frame whose control has focus, with an id the page shares. */
const openWithFrame = async (page: Page) => {
    await servePage(page, {
        title: 'Focus',
        body:
            '<p id="save-error" tabindex="-1">The round was not saved.</p>' +
            '<button type="button" id="target">Target</button>' +
            '<iframe title="Notes" srcdoc="<button type=button id=inner>Inside</button><button type=button id=other>Other</button><p id=save-error tabindex=-1>The frame' +
            "'" +
            's own.</p>"></iframe>',
        script: `import { moveFocus } from './controls.js';
window.moveFocus = moveFocus;
const frame = document.querySelector('iframe');
if (frame.contentDocument?.readyState !== 'complete' || !frame.contentDocument.querySelector('#inner'))
    await new Promise((loaded) => frame.addEventListener('load', loaded, { once: true }));
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    await page.frameLocator('iframe').locator('#inner').focus();
};

test("finds a request's id on the page, where focus was on a control in a frame as it was asked", async ({
    page,
}) => {
    await openWithFrame(page);
    await page.evaluate(() => {
        (window as unknown as Mover).moveFocus('save-error');
    });
    await expect(page.locator('#save-error')).toBeFocused();
});

test('lands a request asked from inside a frame that leaves the page before the request lands', async ({
    page,
}) => {
    await openWithFrame(page);
    await page.evaluate(() => {
        (window as unknown as Mover).moveFocus('target');
        document.querySelector('iframe')?.remove();
    });
    await expect(page.locator('#target')).toBeFocused();
});

test('leaves focus where a visitor moved it between two controls of a frame, as a request asked from the first lands', async ({
    page,
}) => {
    await openWithFrame(page);
    await page.evaluate(() => {
        (window as unknown as Mover).moveFocus('target');
        document
            .querySelector('iframe')
            ?.contentDocument?.querySelector<HTMLElement>('#other')
            ?.focus();
    });
    await settled(page);
    await expect(page.locator('#target')).not.toBeFocused();
    await expect(page.frameLocator('iframe').locator('#other')).toBeFocused();
});

test("finds a request's id on the page where it is given a control in a frame as where focus was", async ({
    page,
}) => {
    await openWithFrame(page);
    await page.evaluate(() => {
        const inner = document.querySelector('iframe')?.contentDocument?.querySelector('#inner');
        (window as unknown as Mover).moveFocus('save-error', { from: inner ?? null });
    });
    await expect(page.locator('#save-error')).toBeFocused();
    await expect(page.frameLocator('iframe').locator('#save-error')).not.toBeFocused();
});

test('lands a request asked from inside a frame that loads another page before the request lands', async ({
    page,
}) => {
    // The frame the request waits for is held until the frame has loaded its new page.
    await stillClock(page.clock);
    await openWithFrame(page);
    await page.evaluate(async () => {
        const frame = document.querySelector('iframe');
        if (!frame) return;
        (window as unknown as Mover).moveFocus('target');
        const loaded = new Promise((done) => {
            frame.addEventListener('load', done, { once: true });
        });
        frame.srcdoc = '<p>The frame loaded again.</p>';
        await loaded;
    });
    await page.clock.runFor(100);
    await expect(page.locator('#target')).toBeFocused();
});

test('lands a request asked from inside a frame the page hides before the request lands', async ({
    page,
}) => {
    await openWithFrame(page);
    await page.evaluate(() => {
        (window as unknown as Mover).moveFocus('target');
        const frame = document.querySelector('iframe');
        if (frame) frame.hidden = true;
    });
    await expect(page.locator('#target')).toBeFocused();
});

/**
 * A page with headings of its own and widgets that draw their buttons in shadow roots, as Lit,
 * Shoelace and Material Web do: one in an open root with a heading that shares an id with the
 * page's and a widget nested in it, one in a closed root with a heading of its own and one that
 * shares an id with the page's, and a frame in an open root. Each button in an open root asks for
 * focus by id as its view arrives.
 */
const openWithWidgets = async (page: Page) => {
    await servePage(page, {
        title: 'Focus',
        body:
            '<main><h2 id="scores" tabindex="-1">Scores</h2><h2 id="round" tabindex="-1">Round</h2>' +
            '<div id="widget"></div><div id="shut"></div><div id="framed"></div></main>',
        script: `import { focusOnArrival, moveFocus } from './controls.js';
window.moveFocus = moveFocus;
const asks = (root) => {
    for (const button of root.querySelectorAll('[data-asks]'))
        button.addEventListener('click', () => focusOnArrival(button.dataset.asks));
};
const widget = document.querySelector('#widget').attachShadow({ mode: 'open' });
widget.innerHTML =
    '<button type="button" id="bring" data-asks="scores">Bring the scores</button>' +
    '<button type="button" id="bring-round" data-asks="round">Bring the round</button>' +
    '<h3 id="round" tabindex="-1">Widget round</h3><span id="nested"></span>';
asks(widget);
const nested = widget.querySelector('#nested').attachShadow({ mode: 'open' });
nested.innerHTML =
    '<button type="button" id="deep-round" data-asks="round">Bring the round from deep</button>' +
    '<button type="button" id="deep-scores" data-asks="scores">Bring the scores from deep</button>';
asks(nested);
const shut = document.querySelector('#shut').attachShadow({ mode: 'closed' });
shut.innerHTML =
    '<button type="button" id="shut-bring">Bring</button><h3 id="shut-own" tabindex="-1">Own</h3>' +
    '<h3 id="scores" tabindex="-1">Widget scores</h3>';
window.shut = shut;
const frame = document.createElement('iframe');
frame.title = 'Notes';
frame.srcdoc = '<button type=button id=inner>Inside</button>';
const loaded = new Promise((done) => frame.addEventListener('load', done, { once: true }));
document.querySelector('#framed').attachShadow({ mode: 'open' }).append(frame);
await loaded;
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
};

test("focuses a heading on the page that a widget's button in an open shadow root asks for by id", async ({
    page,
}) => {
    await openWithWidgets(page);
    await press(page, '#bring');
    await expect(page.locator('#scores')).toBeFocused();
});

test("finds a widget's own id in its shadow root before the same id on the page", async ({
    page,
}) => {
    await openWithWidgets(page);
    await press(page, '#bring-round');
    await expect(page.locator('#widget #round')).toBeFocused();
    await expect(page.locator('main > #round')).not.toBeFocused();
});

test('finds an id in the nearest root outward from a nested shadow root, then on the page', async ({
    page,
}) => {
    await openWithWidgets(page);
    // The widget around the nested one holds a heading of the id the page shares, and is nearer.
    await press(page, '#deep-round');
    await expect(page.locator('#widget #round')).toBeFocused();
    await press(page, '#deep-scores');
    await expect(page.locator('#scores')).toBeFocused();
});

test("finds an id on the page from a closed shadow root, read as its host, and never one of the root's", async ({
    page,
}) => {
    await openWithWidgets(page);
    const ask = (id: string) =>
        page.evaluate((asked) => {
            const { shut } = window as unknown as { shut: ShadowRoot };
            shut.querySelector<HTMLElement>('#shut-bring')?.focus();
            (window as unknown as Mover).moveFocus(asked);
        }, id);
    const focused = () =>
        page.evaluate(() => {
            const { shut } = window as unknown as { shut: ShadowRoot };
            return (shut.activeElement ?? document.activeElement)?.id;
        });
    // Focus inside a closed root reads as its host, so the walk starts in the root the host is in.
    await ask('shut-own');
    await settled(page);
    expect(await focused()).toBe('shut-bring');
    // The closed root holds a heading of the id the page's has, and the page's takes focus.
    await ask('scores');
    await expect(page.locator('main > #scores')).toBeFocused();
    expect(
        await page.evaluate(() => (window as unknown as { shut: ShadowRoot }).shut.activeElement)
    ).toBeNull();
});

for (const named of ['<form name="host"></form>', '<iframe name="host" title="Notes"></iframe>'])
    test(`finds an id on a page holding ${named}, past an id it lacks, with no page error`, async ({
        page,
    }) => {
        // A walk that never ends holds the page, so the test fails at its own time rather than
        // hang.
        test.setTimeout(15_000);
        const errors: string[] = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await servePage(page, {
            title: 'Focus',
            body: `<main><button type="button" id="start">Start</button>${named}<h2 id="scores" tabindex="-1">Scores</h2></main>`,
            script: `import { moveFocus } from './controls.js';
window.moveFocus = moveFocus;
window.ready = true;`,
        });
        await page.waitForFunction(() => 'ready' in window);
        await page.locator('#start').focus();
        // A document gives its named elements as properties, so one named host answers for a host.
        await page.evaluate(() => {
            (window as unknown as Mover).moveFocus('missing');
        });
        await settled(page);
        await page.evaluate(() => {
            (window as unknown as Mover).moveFocus('scores');
        });
        await expect(page.locator('#scores')).toBeFocused({ timeout: 3000 });
        expect(errors).toEqual([]);
    });

test.describe('on a page holding an iframe named defaultView', () => {
    /*
     * A document answers a name with the element that carries it, and an iframe named
     * `defaultView` answers with its own window, whose frame is that iframe on the same page, so a
     * walk out through frames that read the window off the document would never end. A walk that
     * never ends holds the page, so each test fails at its own time rather than hang.
     */
    const NAMED = '<iframe name="defaultView" title="Notes"></iframe>';

    type Named = { openEdit: () => void; keepFocus: (part: Element, target: string) => void };

    const openNamed = async (page: Page, body: string, script: string) => {
        test.setTimeout(15_000);
        await servePage(page, { title: 'Focus', body, script: `${script}\nwindow.ready = true;` });
        await page.waitForFunction(() => 'ready' in window);
        expect(
            await page.evaluate(
                () => (document as unknown as { defaultView: unknown }).defaultView !== window
            )
        ).toBe(true);
    };

    test('opens a dialog with focus on its first field', async ({ page }) => {
        const errors: string[] = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await openNamed(
            page,
            `<main><button type="button" id="opener">Edit</button>${NAMED}</main>` +
                '<dialog class="dk-dialog" id="edit" aria-labelledby="edit-title"><h2 id="edit-title">Edit the round</h2>' +
                '<form class="dk-close" method="dialog"><button type="submit" class="dk-button">Close</button></form>' +
                '<input id="score" aria-label="Score"></dialog>',
            `import { attachDialog } from './controls.js';
window.openEdit = attachDialog(document.querySelector('#edit'));`
        );
        await page.locator('#opener').focus();
        await page.evaluate(() => {
            (window as unknown as Named).openEdit();
        });
        await expect(page.locator('#edit')).toHaveJSProperty('open', true, { timeout: 3000 });
        await expect(page.locator('#score')).toBeFocused({ timeout: 3000 });
        expect(errors).toEqual([]);
    });

    test('keeps focus in a part of a frame beside it as the focused control goes', async ({
        page,
    }) => {
        const errors: string[] = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await openNamed(
            page,
            `<main><h1>Scores</h1>${NAMED}<iframe id="results" title="Results" srcdoc="<main><h2 id=heading tabindex=-1>Results</h2><div id=part><button type=button id=inside>Inside</button></div></main>"></iframe></main>`,
            `import { keepFocus } from './controls.js';
const frame = document.querySelector('#results');
if (frame.contentDocument?.readyState !== 'complete' || !frame.contentDocument.querySelector('#part'))
    await new Promise((loaded) => frame.addEventListener('load', loaded, { once: true }));
window.keepFocus = keepFocus;`
        );
        const inner = page.frameLocator('#results');
        await inner.locator('#inside').focus();
        await page.evaluate(() => {
            const doc = document.querySelector<HTMLIFrameElement>('#results')?.contentDocument;
            const part = doc?.querySelector('#part');
            if (!part) throw new Error('expected the part in the frame');
            (window as unknown as Named).keepFocus(part, 'heading');
            doc?.querySelector('#inside')?.remove();
        });
        await expect(inner.locator('#heading')).toBeFocused({ timeout: 3000 });
        expect(errors).toEqual([]);
    });
});

test("finds a request's id on the page, where focus was in a frame inside a shadow root", async ({
    page,
}) => {
    await openWithWidgets(page);
    await page.frameLocator('#framed iframe').locator('#inner').focus();
    await page.evaluate(() => {
        (window as unknown as Mover).moveFocus('scores');
    });
    await expect(page.locator('#scores')).toBeFocused();
});

/**
 * A page with a view it brings a second after a press, and a frame of its own origin with two
 * controls, the first of which brings the view too, and where `held`, a piece attached on the
 * second.
 */
const openWithArrival = async (page: Page, held = false) => {
    await stillClock(page.clock);
    await servePage(page, {
        title: 'Focus',
        body:
            '<button type="button" id="bring">Bring the scores</button>' +
            '<button type="button" id="bring-only">Bring the scores here</button>' +
            '<h2 id="scores" tabindex="-1" hidden>Scores</h2>' +
            '<iframe title="Notes" srcdoc="<button type=button id=first>First</button><button type=button id=second>Second</button><input id=note aria-label=Note>"></iframe>',
        script: `import { attachBusy, focusOnArrival } from './controls.js';
const frame = document.querySelector('iframe');
if (frame.contentDocument?.readyState !== 'complete' || !frame.contentDocument.querySelector('#second'))
    await new Promise((loaded) => frame.addEventListener('load', loaded, { once: true }));
const inner = frame.contentDocument;
if (${String(held)}) attachBusy(inner.querySelector('#second'));
const bring = () => {
    setTimeout(() => {
        document.querySelector('#scores').hidden = false;
        focusOnArrival('scores');
    }, 1000);
};
// The page's button brings the view and takes the visitor into the frame, as a page that opens its
// notes beside the scores does.
document.querySelector('#bring').addEventListener('click', () => {
    inner.querySelector('#first').focus();
    bring();
});
inner.querySelector('#first').addEventListener('click', bring);
document.querySelector('#bring-only').addEventListener('click', bring);
window.bring = bring;
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
};

test('leaves focus in a frame where the visitor tabbed after a press on the page, as the view it brought arrives', async ({
    page,
    browserName,
}) => {
    await openWithArrival(page);
    await press(page, '#bring');
    const inner = page.frameLocator('iframe');
    await expect(inner.locator('#first')).toBeFocused();
    await page.keyboard.press(tabKey(browserName));
    await expect(inner.locator('#second')).toBeFocused();
    await page.clock.runFor(1100);
    await expect(page.locator('#scores')).toBeVisible();
    await page.clock.runFor(100);
    await expect(page.locator('#scores')).not.toBeFocused();
    await expect(inner.locator('#second')).toBeFocused();
});

test('leaves focus in a frame holding no piece that the page moved focus into after a press, as the view the press brought arrives', async ({
    page,
}) => {
    await openWithArrival(page);
    await press(page, '#bring');
    const inner = page.frameLocator('iframe');
    await expect(inner.locator('#first')).toBeFocused();
    await page.clock.runFor(1100);
    await expect(page.locator('#scores')).toBeVisible();
    await page.clock.runFor(100);
    await expect(page.locator('#scores')).not.toBeFocused();
    await expect(inner.locator('#first')).toBeFocused();
});

test('focuses the view a press brought where the page moved focus into a frame holding a piece and back, which the kit hears', async ({
    page,
}) => {
    await openWithArrival(page, true);
    await press(page, '#bring');
    await expect(page.frameLocator('iframe').locator('#first')).toBeFocused();
    // Back on the control pressed, so the view finds focus where it was at the press, and takes it
    // only where focus entering the frame left the press standing.
    await page.evaluate(() => {
        document.querySelector<HTMLElement>('#bring')?.focus();
    });
    await page.clock.runFor(1100);
    await expect(page.locator('#scores')).toBeVisible();
    await page.clock.runFor(100);
    await expect(page.locator('#scores')).toBeFocused();
});

test('leaves focus in a frame holding a piece that the page moved focus into after a press, as the view the press brought arrives', async ({
    page,
}) => {
    await openWithArrival(page, true);
    await press(page, '#bring');
    const inner = page.frameLocator('iframe');
    await expect(inner.locator('#first')).toBeFocused();
    await page.clock.runFor(1100);
    await expect(page.locator('#scores')).toBeVisible();
    await page.clock.runFor(100);
    await expect(page.locator('#scores')).not.toBeFocused();
    await expect(inner.locator('#first')).toBeFocused();
});

test('leaves focus on a control pressed inside a frame holding no piece, as the view the press brought arrives', async ({
    page,
}) => {
    await openWithArrival(page);
    const inner = page.frameLocator('iframe');
    await inner.locator('#first').focus();
    await page.keyboard.press('Enter');
    await page.clock.runFor(1100);
    await expect(page.locator('#scores')).toBeVisible();
    await page.clock.runFor(100);
    await expect(page.locator('#scores')).not.toBeFocused();
    await expect(inner.locator('#first')).toBeFocused();
});

for (const where of ['a frame that loaded another page', 'a frame the page added inside a frame'])
    test(`leaves focus on a control pressed inside ${where}, holding no piece, as the view the press brought arrives`, async ({
        page,
    }) => {
        await openWithArrival(page);
        await page.evaluate(async (nested) => {
            const frame = document.querySelector('iframe');
            const holder = nested ? frame?.contentDocument?.createElement('iframe') : frame;
            if (!frame || !holder) return;
            const loaded = new Promise((done) => {
                holder.addEventListener('load', done, { once: true });
            });
            holder.srcdoc = '<button type="button" id="later">Later</button>';
            if (nested) frame.contentDocument?.body.append(holder);
            await loaded;
            holder.contentDocument
                ?.querySelector('#later')
                ?.addEventListener('click', (window as unknown as { bring: () => void }).bring);
        }, where === 'a frame the page added inside a frame');
        const inner =
            where === 'a frame that loaded another page'
                ? page.frameLocator('iframe')
                : page.frameLocator('iframe').frameLocator('iframe');
        await inner.locator('#later').focus();
        await page.keyboard.press('Enter');
        await page.clock.runFor(1100);
        await expect(page.locator('#scores')).toBeVisible();
        await page.clock.runFor(100);
        await expect(page.locator('#scores')).not.toBeFocused();
        await expect(inner.locator('#later')).toBeFocused();
    });

test("hears a frame's document once, however many pieces are attached in it, until the last is taken down", async ({
    page,
}) => {
    await openCounted(page, {
        clock: false,
        title: 'Focus',
        body: '<iframe title="Notes" srcdoc="<button type=button>One</button><button type=button>Two</button>"></iframe>',
        script: `import { attachBusy } from './controls.js';
const frame = document.querySelector('iframe');
if (frame.contentDocument?.readyState !== 'complete' || frame.contentDocument.querySelectorAll('button').length < 2)
    await new Promise((loaded) => frame.addEventListener('load', loaded, { once: true }));
const [one, two] = frame.contentDocument.querySelectorAll('button');
const first = new AbortController();
const second = new AbortController();
window.frame = frame;
window.attachOne = () => attachBusy(one, { signal: first.signal });
window.attachTwo = () => attachBusy(two, { signal: second.signal });
window.first = first;
window.second = second;
window.ready = true;`,
    });
    const inFrame = (): Promise<number> =>
        page.evaluate('frame.contentWindow.leaks.counts().documentListeners');
    const page0 = await leaksOf(page);
    const before = await inFrame();
    await page.evaluate('attachOne()');
    const heard = await inFrame();
    expect(heard).toBeGreaterThan(before);
    await page.evaluate('attachTwo()');
    expect(await inFrame()).toBe(heard);
    // A takedown runs a microtask after its signal aborts, before the next read.
    await page.evaluate('first.abort()');
    expect(await inFrame()).toBe(heard);
    await page.evaluate('second.abort()');
    expect(await inFrame()).toBe(before);
    expect((await leaksOf(page)).documentListeners).toBe(page0.documentListeners);
});

test('leaves focus in a field of a frame the visitor clicked and typed in after a press on the page, as the view it brought arrives', async ({
    page,
}) => {
    await openWithArrival(page);
    await page.locator('#bring-only').click();
    const inner = page.frameLocator('iframe');
    await inner.locator('#note').click();
    await page.keyboard.type('A');
    await page.clock.runFor(1100);
    await expect(page.locator('#scores')).toBeVisible();
    await page.clock.runFor(100);
    await expect(page.locator('#scores')).not.toBeFocused();
    await expect(inner.locator('#note')).toBeFocused();
});

test('takes a keydown with no key, as autofill sends, for no input and throws nothing', async ({
    page,
}) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await openWithArrival(page);
    await page.locator('#bring-only').click();
    await page.evaluate(() => {
        const inner = document.querySelector('iframe')?.contentDocument;
        for (const target of [document.body, inner?.querySelector('#note')])
            target?.dispatchEvent(new Event('keydown', { bubbles: true }));
    });
    await page.clock.runFor(1100);
    await expect(page.locator('#scores')).toBeVisible();
    await page.clock.runFor(100);
    await expect(page.locator('#scores')).toBeFocused();
    expect(errors).toEqual([]);
});

/** The page a frame shows, with a control and a picture the server holds back. */
const NOTES = '<!doctype html><title>Notes</title><button type="button" id="later">Later</button>';

for (const how of ['a frame of the page still loading', 'a frame the page writes'] as const)
    test(`leaves focus on a control pressed inside ${how}, holding no piece, as the view the press brought arrives`, async ({
        page,
    }) => {
        await stillClock(page.clock);
        const slow = how === 'a frame of the page still loading';
        const shown = slow ? '<iframe title="Notes" src="/notes.html"></iframe>' : '';
        // The frame's page and its picture are the page's routes, which come before the context's.
        await page.route('**/held.png', () => undefined);
        await page.route('**/notes.html', (route) =>
            route.fulfill({
                contentType: 'text/html',
                body: slow ? `${NOTES}<img src="/held.png" alt="">` : NOTES,
            })
        );
        await servePage(page.context(), {
            title: 'Focus',
            body: `<h2 id="scores" tabindex="-1" hidden>Scores</h2>${shown}`,
            script: `import { focusOnArrival } from './controls.js';
window.bring = () => {
    setTimeout(() => {
        document.querySelector('#scores').hidden = false;
        focusOnArrival('scores');
    }, 1000);
};
if (${String(!slow)}) {
    const frame = document.createElement('iframe');
    frame.title = 'Notes';
    document.body.append(frame);
    const inner = frame.contentDocument;
    inner.open();
    inner.write(${JSON.stringify(NOTES)});
    inner.close();
}
window.ready = true;`,
        });
        // The picture never comes, so a frame showing it is still loading as the visitor presses.
        await page.goto(`${ORIGIN}/`, { waitUntil: 'commit' });
        await page.waitForFunction(() => 'ready' in window);
        await expect
            .poll(() =>
                page.evaluate(() =>
                    Boolean(
                        document.querySelector('iframe')?.contentDocument?.querySelector('#later')
                    )
                )
            )
            .toBe(true);
        const loading = await page.evaluate(() => {
            const inner = document.querySelector('iframe')?.contentDocument;
            const later = inner?.querySelector<HTMLElement>('#later');
            later?.addEventListener('click', (window as unknown as { bring: () => void }).bring);
            later?.focus();
            return inner?.readyState !== 'complete';
        });
        expect(loading).toBe(slow);
        await page.keyboard.press('Enter');
        await page.clock.runFor(1100);
        await expect(page.locator('#scores')).toBeVisible();
        await page.clock.runFor(100);
        await expect(page.locator('#scores')).not.toBeFocused();
        await expect(page.locator('iframe')).toBeFocused();
    });

for (const how of [
    'pressed by pointer',
    'clicked by the page, loaded before the controls',
] as const)
    test(`leaves focus where it is as a view arrives, brought by a press inside an object showing a page of the page's origin that holds no piece, ${how}`, async ({
        page,
    }) => {
        const early = how !== 'pressed by pointer';
        // Firefox loads an object's page past a test's routes, so a server of the test's own serves
        // it, at the origin the page is served from.
        const server = createServer((_, response) => {
            response.setHeader('content-type', 'text/html');
            response.end(NOTES);
        });
        server.listen(0, '127.0.0.1');
        await once(server, 'listening');
        const { port } = server.address() as AddressInfo;
        try {
            await stillClock(page.clock);
            const origin = `http://127.0.0.1:${String(port)}`;
            // The page's route, which comes before the context's, sends the object's page to the
            // server.
            await page.route('**/notes.html', (route) => route.continue());
            // Loaded before the controls, the object is found only by the walk as they load, and a
            // click the page's script makes in it moves no focus, so nothing else finds it.
            await servePage(page.context(), {
                origin,
                title: 'Focus',
                body:
                    '<h2 id="scores" tabindex="-1" hidden>Scores</h2>' +
                    '<object data="/notes.html" type="text/html" title="Notes"></object>',
                script: `const shown = document.querySelector('object');
if (${String(early)} && !shown.contentDocument?.querySelector('#later'))
    await new Promise((loaded) => shown.addEventListener('load', loaded, { once: true }));
const { focusOnArrival } = await import('./controls.js');
window.bring = () => {
    setTimeout(() => {
        document.querySelector('#scores').hidden = false;
        focusOnArrival('scores');
    }, 1000);
};
window.ready = true;`,
            });
            await page.goto(`${origin}/`);
            await page.waitForFunction(() => 'ready' in window);
            await expect
                .poll(() =>
                    page.evaluate(() =>
                        Boolean(
                            document
                                .querySelector<HTMLObjectElement>('object')
                                ?.contentDocument?.querySelector('#later')
                        )
                    )
                )
                .toBe(true);
            // Playwright lists no frame for an object in Firefox, so a press by pointer is made
            // where the button is drawn.
            const at = await page.evaluate((scripted) => {
                const shown = document.querySelector<HTMLObjectElement>('object');
                const later = shown?.contentDocument?.querySelector<HTMLElement>('#later');
                later?.addEventListener('click', () => {
                    (window as unknown as { bring: () => void }).bring();
                });
                if (scripted) later?.click();
                const outer = shown?.getBoundingClientRect();
                const inner = later?.getBoundingClientRect();
                return outer && inner
                    ? {
                          x: outer.x + inner.x + inner.width / 2,
                          y: outer.y + inner.y + inner.height / 2,
                      }
                    : null;
            }, early);
            if (!at) throw new Error("expected the object's button to be drawn");
            if (!early) await page.mouse.click(at.x, at.y);
            await page.clock.runFor(1100);
            await expect(page.locator('#scores')).toBeVisible();
            await page.clock.runFor(100);
            await expect(page.locator('#scores')).not.toBeFocused();
        } finally {
            server.close();
        }
    });

/**
 * A frame's page with a field, a control that brings the view and a picture the server holds back,
 * so the page is still loading as the visitor presses in it.
 */
const HELD =
    '<!doctype html><title>Notes</title><input id="note" aria-label="Note">' +
    '<button type="button" id="later">Later</button><img src="/held.png" alt="">' +
    "<script>document.querySelector('#later').addEventListener('click', () => top.bring());</script>";

/** A frame's page with a form that brings the view as it is sent to a page of another origin. */
const SENDS =
    '<!doctype html><title>Card</title><form action="https://other.test/check">' +
    '<input id="card" aria-label="Card"><button id="send">Send</button></form>' +
    "<script>document.querySelector('form').addEventListener('submit', () => top.bring());</script>";

/** A page of another origin with a field, as a payment field or a bank's check is. */
const FAR = '<!doctype html><title>Check</title><input id="code" aria-label="Code">';

/**
 * A page with a button that brings a view a second after its press, the frames given, the pages
 * they show served by the page's routes, and a host with an open shadow root holding a frame with a
 * field and a button that brings the view, as a widget drawn in a shadow root holds a frame, and
 * one with a closed root holding another, which the page keeps a hold of for the test to reach. The
 * view names its heading by the element, since an id is looked for where focus was, which in that
 * frame is the shadow root. Where a frame shows notes.html, the page's own load waits on the
 * picture it holds back, so the test goes to the page without waiting for its load.
 */
const openWithFrames = async (page: Page, frames = '') => {
    await stillClock(page.clock);
    await page.route('**/held.png', () => undefined);
    await page.route('**/notes.html', (route) =>
        route.fulfill({ contentType: 'text/html', body: HELD })
    );
    await page.route('**/card.html', (route) =>
        route.fulfill({ contentType: 'text/html', body: SENDS })
    );
    await page.route('https://other.test/**', (route) =>
        route.fulfill({ contentType: 'text/html', body: FAR })
    );
    await servePage(page.context(), {
        title: 'Focus',
        body:
            '<button type="button" id="bring">Bring the scores</button>' +
            '<h2 id="scores" tabindex="-1" hidden>Scores</h2><div id="host"></div>' +
            '<div id="shut"></div>' +
            frames,
        script: `import { focusOnArrival, moveFocus } from './controls.js';
window.moveFocus = moveFocus;
window.bring = () => {
    setTimeout(() => {
        document.querySelector('#scores').hidden = false;
        focusOnArrival(document.querySelector('#scores'));
    }, 1000);
};
document.querySelector('#bring').addEventListener('click', window.bring);
const shadowed = document.createElement('iframe');
shadowed.title = 'Widget';
shadowed.srcdoc = '<input id=widget aria-label=Widget><button type=button id=go>Go</button>';
const closed = document.createElement('iframe');
closed.title = 'Closed';
closed.srcdoc = '<input id=shut aria-label=Shut>';
const loaded = Promise.all(
    [shadowed, closed].map((frame) => new Promise((done) => frame.addEventListener('load', done, { once: true })))
);
document.querySelector('#host').attachShadow({ mode: 'open' }).append(shadowed);
document.querySelector('#shut').attachShadow({ mode: 'closed' }).append(closed);
window.shut = closed;
await loaded;
shadowed.contentDocument.querySelector('#go').addEventListener('click', window.bring);
window.ready = true;`,
    });
    await page.goto(`${ORIGIN}/`, { waitUntil: 'commit' });
    await page.waitForFunction(() => 'ready' in window);
};

/** Lets the view arrive a second after the press that brought it, and its request land. */
const arrive = async (page: Page) => {
    await page.clock.runFor(1100);
    await expect(page.locator('#scores')).toBeVisible();
    await page.clock.runFor(100);
};

/** The page's errors, gathered from now on. */
const errorsOf = (page: Page): string[] => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    return errors;
};

test('leaves focus in a field of a frame inside a shadow root the visitor clicked and typed in after a press on the page, as the view arrives', async ({
    page,
}) => {
    await openWithFrames(page);
    await press(page, '#bring');
    const widget = page.frameLocator('#host iframe').locator('#widget');
    await widget.click();
    await page.keyboard.type('A');
    await arrive(page);
    await expect(page.locator('#scores')).not.toBeFocused();
    await expect(widget).toBeFocused();
});

test('never takes focus from a field of a frame inside a shadow root pressed with no pause after a press on the page', async ({
    page,
}) => {
    await openWithFrames(page);
    await press(page, '#bring');
    const widget = page.frameLocator('#host iframe').locator('#widget');
    const { x, y, width, height } = await box(widget, 'the field in the frame');
    await page.mouse.move(x + width / 2, y + height / 2);
    // Down and up with nothing between, so the click comes as soon after focus enters as it can.
    await page.mouse.down();
    await page.mouse.up();
    await expect(widget).toBeFocused();
    await arrive(page);
    await expect(page.locator('#scores')).not.toBeFocused();
    await expect(widget).toBeFocused();
});

test('leaves focus where it is for a press in a frame inside a shadow root holding no piece, first entered by that press, read between down and up', async ({
    page,
}) => {
    await openWithFrames(page);
    const go = page.frameLocator('#host iframe').locator('#go');
    const { x, y, width, height } = await box(go, 'the button in the frame');
    await page.mouse.move(x + width / 2, y + height / 2);
    await page.mouse.down();
    // The clock moves timers alone, so a read put off a task comes here, before the click.
    await page.clock.runFor(1);
    await page.mouse.up();
    await arrive(page);
    await expect(page.locator('#scores')).not.toBeFocused();
});

test("focuses a view's heading for a press with no pause in a frame inside a shadow root holding a piece, first entered by that press", async ({
    page,
}) => {
    await openWithFrames(page);
    await page.evaluate(async () => {
        // A path held in a value, so the page's own module is imported, not one the test resolves.
        const kit = '/controls.js';
        const { attachBusy } = (await import(kit)) as {
            attachBusy: (button: HTMLElement) => unknown;
        };
        const found = document
            .querySelector('#host')
            ?.shadowRoot?.querySelector('iframe')
            ?.contentDocument?.querySelector<HTMLElement>('#go');
        if (!found) throw new Error('no #go in the frame inside the shadow root');
        attachBusy(found);
    });
    const go = page.frameLocator('#host iframe').locator('#go');
    const { x, y, width, height } = await box(go, 'the button in the frame');
    await page.mouse.move(x + width / 2, y + height / 2);
    // Down and up with no tick of the clock between, so the click comes before any read of focus
    // put off a task, as Firefox puts one off, and only a frame heard before the press hears it.
    await page.mouse.down();
    await page.mouse.up();
    await arrive(page);
    await expect(page.locator('#scores')).toBeFocused();
});

test('leaves focus where it is for a press with no pause in a frame inside a shadow root holding no piece, after a click there and on the page', async ({
    page,
}) => {
    await openWithFrames(page);
    const frame = page.frameLocator('#host iframe');
    await frame.locator('#widget').click();
    await page.clock.runFor(10);
    // Back on the page, as a visitor who clicked the page between two visits to the frame.
    await page.mouse.click(1000, 600);
    await page.clock.runFor(10);
    await expect(frame.locator('#widget')).not.toBeFocused();
    const { x, y, width, height } = await box(frame.locator('#go'), 'the button in the frame');
    await page.mouse.move(x + width / 2, y + height / 2);
    await page.mouse.down();
    await page.mouse.up();
    await arrive(page);
    await expect(page.locator('#scores')).not.toBeFocused();
});

test('leaves focus in a field of a frame inside a closed shadow root the visitor clicked into after a press on the page, as the view arrives', async ({
    page,
}) => {
    await openWithFrames(page);
    await press(page, '#bring');
    // Playwright reaches no frame inside a closed root, so the press is made where the field is.
    const at = await page.evaluate(() => {
        const frame = (window as unknown as { shut: HTMLIFrameElement }).shut;
        const outer = frame.getBoundingClientRect();
        const inner = frame.contentDocument?.querySelector('#shut')?.getBoundingClientRect();
        return inner
            ? { x: outer.x + inner.x + inner.width / 2, y: outer.y + inner.y + inner.height / 2 }
            : null;
    });
    if (!at) throw new Error('expected the field in the closed root to be drawn');
    await page.mouse.click(at.x, at.y);
    const inClosed = () =>
        page.evaluate(() => {
            const frame = (window as unknown as { shut: HTMLIFrameElement }).shut;
            return (
                frame.contentDocument?.activeElement?.id === 'shut' &&
                frame.contentDocument.hasFocus()
            );
        });
    expect(await inClosed()).toBe(true);
    await arrive(page);
    await expect(page.locator('#scores')).not.toBeFocused();
    expect(await inClosed()).toBe(true);
});

test('leaves focus where it is as a view arrives, brought by a press in a frame holding no piece that the page added after its load, whose page is still loading', async ({
    page,
}) => {
    await openWithFrames(page);
    await page.evaluate(() => {
        const frame = document.createElement('iframe');
        frame.title = 'Notes';
        frame.src = '/notes.html';
        document.body.append(frame);
    });
    const later = page.frameLocator('iframe[title="Notes"]').locator('#later');
    await expect(later).toBeAttached();
    expect(
        await page.evaluate(
            () =>
                document.querySelector<HTMLIFrameElement>('iframe[title="Notes"]')?.contentDocument
                    ?.readyState
        )
    ).not.toBe('complete');
    await later.click();
    await arrive(page);
    await expect(page.locator('#scores')).not.toBeFocused();
});

test("leaves focus where it is as a view arrives, brought by a press in a frame's next page holding no piece, before its load, with focus in the frame", async ({
    page,
}) => {
    await openWithFrames(page, '<iframe title="Card" src="/card.html"></iframe>');
    const frame = page.frameLocator('iframe[title="Card"]');
    await expect(frame.locator('#card')).toBeAttached();
    // Focus stays in the frame as it goes on, so no move of focus brings the next page to the page.
    await frame.locator('#card').focus();
    await page.evaluate(() => {
        const frame = document.querySelector<HTMLIFrameElement>('iframe[title="Card"]');
        if (frame?.contentWindow) frame.contentWindow.location.href = '/notes.html';
    });
    const later = frame.locator('#later');
    await expect(later).toBeAttached();
    // The frame's next page is read a task after it goes, and the visitor presses a moment later.
    await page.clock.runFor(10);
    expect(
        await page.evaluate(() => {
            const frame = document.querySelector<HTMLIFrameElement>('iframe[title="Card"]');
            return {
                focused: document.activeElement === frame,
                loading: frame?.contentDocument?.readyState !== 'complete',
            };
        })
    ).toEqual({ focused: true, loading: true });
    await later.click();
    await arrive(page);
    await expect(page.locator('#scores')).not.toBeFocused();
});

test('leaves focus in a frame of another origin the visitor clicked into after a press on the page, as the view arrives', async ({
    page,
}) => {
    await openWithFrames(page, '<iframe title="Pay" src="https://other.test/pay"></iframe>');
    const code = page.frameLocator('iframe[title="Pay"]').locator('#code');
    await expect(code).toBeAttached();
    await press(page, '#bring');
    await code.click();
    await arrive(page);
    await expect(page.locator('#scores')).not.toBeFocused();
    await expect(code).toBeFocused();
});

test('leaves focus in a frame whose form went on to a page of another origin with focus inside, as the view the submit brought arrives', async ({
    page,
}) => {
    const errors = errorsOf(page);
    await openWithFrames(page, '<iframe title="Card" src="/card.html"></iframe>');
    const frame = page.frameLocator('iframe[title="Card"]');
    await frame.locator('#card').click();
    await page.keyboard.type('4');
    await frame.locator('#send').click();
    const code = frame.locator('#code');
    await expect(code).toBeAttached();
    // The frame's next page is read a task after it goes.
    await page.clock.runFor(10);
    await code.click();
    await arrive(page);
    await expect(page.locator('#scores')).not.toBeFocused();
    await expect(code).toBeFocused();
    expect(errors).toEqual([]);
});

test('still leaves focus, as before, in a frame the page holds whose form went on to a page of another origin with focus inside, as the view the submit brought arrives with no input since', async ({
    page,
}) => {
    await openWithFrames(page, '<iframe title="Card" src="/card.html"></iframe>');
    const frame = page.frameLocator('iframe[title="Card"]');
    await frame.locator('#card').click();
    // The order matters: running the clock now lets the kit follow focus into the frame a task
    // after the page's blur, as Firefox has it do, before the frame goes on, as it does in real
    // time, where a still clock would hold that read back until after.
    await page.clock.runFor(10);
    await page.keyboard.type('4');
    await frame.locator('#send').click();
    await expect(frame.locator('#code')).toBeAttached();
    // Nothing moves focus as the frame goes on, so only the read after its page went clears.
    await page.clock.runFor(10);
    await arrive(page);
    await expect(page.locator('#scores')).not.toBeFocused();
    await expect(page.locator('iframe[title="Card"]')).toBeFocused();
});

/** Attaches a piece on the control named inside the frame with the title given, so the kit hears it. */
const hold = (page: Page, title: string, control: string) =>
    page.evaluate(
        async ([frameTitle, name]) => {
            // A path held in a value, so the page's own module is imported, not one the test
            // resolves.
            const kit = '/controls.js';
            const { attachBusy } = (await import(kit)) as {
                attachBusy: (button: HTMLElement) => unknown;
            };
            const frame = document.querySelector<HTMLIFrameElement>(
                `iframe[title="${frameTitle}"]`
            );
            const found = frame?.contentDocument?.querySelector<HTMLElement>(name);
            if (!found) throw new Error(`no ${name} in the frame ${frameTitle}`);
            attachBusy(found);
        },
        [title, control] as const
    );

test('leaves focus in a frame of another origin inside a frame holding a piece, clicked into after a press in that frame, as the view arrives', async ({
    page,
}) => {
    await openWithFrames(
        page,
        `<iframe title="Holds" srcdoc="<button type=button id=held>Bring</button><iframe title=Pay src=https://other.test/pay></iframe>"></iframe>`
    );
    const holds = page.frameLocator('iframe[title="Holds"]');
    const code = holds.frameLocator('iframe[title="Pay"]').locator('#code');
    await expect(code).toBeAttached();
    await hold(page, 'Holds', '#held');
    await page.evaluate(() => {
        document
            .querySelector<HTMLIFrameElement>('iframe[title="Holds"]')
            ?.contentDocument?.querySelector('#held')
            ?.addEventListener('click', () => {
                (window as unknown as { bring: () => void }).bring();
            });
    });
    await holds.locator('#held').focus();
    await page.keyboard.press('Enter');
    await code.click();
    await arrive(page);
    await expect(page.locator('#scores')).not.toBeFocused();
    await expect(code).toBeFocused();
});

test('leaves focus in a frame holding a piece whose form went on to a page of another origin with focus inside, as the view the submit brought arrives with no input since', async ({
    page,
}) => {
    await openWithFrames(page, '<iframe title="Card" src="/card.html"></iframe>');
    const frame = page.frameLocator('iframe[title="Card"]');
    await expect(frame.locator('#send')).toBeAttached();
    await hold(page, 'Card', '#send');
    await frame.locator('#card').click();
    await page.keyboard.type('4');
    await frame.locator('#send').click();
    await expect(frame.locator('#code')).toBeAttached();
    await arrive(page);
    await expect(page.locator('#scores')).not.toBeFocused();
    await expect(page.locator('iframe[title="Card"]')).toBeFocused();
});

test("hears nothing in a frame of the page's origin inside one of another origin, where a piece is attached", async ({
    page,
}) => {
    await openWithFrames(page);
    await countLeaks(page);
    await page.route('https://other.test/holder', (route) =>
        route.fulfill({
            contentType: 'text/html',
            body: `<!doctype html><title>Holder</title><iframe name="inner" title="Inner" src="${ORIGIN}/inner"></iframe>`,
        })
    );
    await page.route(`${ORIGIN}/inner`, (route) =>
        route.fulfill({
            contentType: 'text/html',
            body: '<!doctype html><title>Inner</title><button type="button" id="inner-bring">Bring the scores</button><script>document.querySelector("#inner-bring").addEventListener("click", () => top.bring());</script>',
        })
    );
    await page.evaluate(() => {
        const frame = document.createElement('iframe');
        frame.title = 'Holder';
        frame.src = 'https://other.test/holder';
        document.body.append(frame);
    });
    await expect.poll(() => page.frame({ name: 'inner' })?.url()).toBe(`${ORIGIN}/inner`);
    const inner = page.frame({ name: 'inner' });
    if (!inner) throw new Error('expected the inner frame');
    await expect(inner.locator('#inner-bring')).toBeAttached();
    const listening = (): Promise<number> =>
        inner.evaluate<number>('window.leaks.counts().documentListeners');
    const before = await listening();
    // The inner frame reaches the page, of its own origin, and attaches a piece there by the kit
    // the page loaded, which cannot reach back through the frame of another origin around it.
    await inner.evaluate(async () => {
        const { attachBusy } = (await (
            top as unknown as { eval: (code: string) => Promise<unknown> }
        ).eval("import('/controls.js')")) as { attachBusy: (button: HTMLElement) => unknown };
        const button = document.querySelector<HTMLElement>('#inner-bring');
        if (button) attachBusy(button);
    });
    expect(await listening()).toBe(before);
    await inner.locator('#inner-bring').click();
    await arrive(page);
    await expect(page.locator('#scores')).not.toBeFocused();
});

test('leaves focus in a frame of another origin inside a frame holding a piece, clicked into after a press by pointer in that frame, as the view arrives', async ({
    page,
}) => {
    await openWithFrames(
        page,
        `<iframe title="Holds" srcdoc="<button type=button id=held>Bring</button><iframe title=Pay src=https://other.test/pay></iframe>"></iframe>`
    );
    const holds = page.frameLocator('iframe[title="Holds"]');
    const code = holds.frameLocator('iframe[title="Pay"]').locator('#code');
    await expect(code).toBeAttached();
    await hold(page, 'Holds', '#held');
    await page.evaluate(() => {
        document
            .querySelector<HTMLIFrameElement>('iframe[title="Holds"]')
            ?.contentDocument?.querySelector('#held')
            ?.addEventListener('click', () => {
                (window as unknown as { bring: () => void }).bring();
            });
    });
    // Safari leaves focus off a button a pointer presses, so the frame's body has it and no control
    // of the frame loses focus as the visitor goes on into the frame inside it.
    await holds.locator('#held').click();
    // A moment passes, as it does for a visitor, so the kit has followed focus into the frame.
    await page.clock.runFor(10);
    await code.click();
    await arrive(page);
    await expect(page.locator('#scores')).not.toBeFocused();
    await expect(code).toBeFocused();
});

test('leaves focus in a frame whose last piece was taken down after a press on it, where the visitor clicked a field, as the view arrives', async ({
    page,
}) => {
    await openWithFrames(
        page,
        '<iframe title="Notes" srcdoc="<button type=button id=save>Save</button><input id=note aria-label=Note>"></iframe>'
    );
    const frame = page.frameLocator('iframe[title="Notes"]');
    await expect(frame.locator('#note')).toBeAttached();
    await page.evaluate(async () => {
        const kit = '/controls.js';
        const { attachBusy } = (await import(kit)) as {
            attachBusy: (button: HTMLElement, options: { signal: AbortSignal }) => unknown;
        };
        const save = document
            .querySelector<HTMLIFrameElement>('iframe[title="Notes"]')
            ?.contentDocument?.querySelector<HTMLElement>('#save');
        if (!save) throw new Error('expected the button in the frame');
        const unmount = new AbortController();
        attachBusy(save, { signal: unmount.signal });
        // The save takes its button down, as a view that unmounts it does, and brings the view.
        save.addEventListener('click', () => {
            unmount.abort();
            (window as unknown as { bring: () => void }).bring();
        });
    });
    await frame.locator('#save').focus();
    // A moment passes, as it does for a visitor, so the kit has followed focus into the frame.
    await page.clock.runFor(10);
    await page.keyboard.press('Enter');
    await page.clock.runFor(10);
    await frame.locator('#note').click();
    await arrive(page);
    await expect(page.locator('#scores')).not.toBeFocused();
    await expect(frame.locator('#note')).toBeFocused();
});

test("focuses a view's heading as it arrives, brought by a press in a frame holding a piece that the press takes from the page", async ({
    page,
}) => {
    await openWithFrames(
        page,
        '<iframe title="Overlay" srcdoc="<button type=button id=continue>Continue</button>"></iframe>'
    );
    const frame = page.frameLocator('iframe[title="Overlay"]');
    await expect(frame.locator('#continue')).toBeAttached();
    await hold(page, 'Overlay', '#continue');
    await page.evaluate(() => {
        const overlay = document.querySelector<HTMLIFrameElement>('iframe[title="Overlay"]');
        overlay?.contentDocument?.querySelector('#continue')?.addEventListener('click', () => {
            overlay.remove();
            (window as unknown as { bring: () => void }).bring();
        });
    });
    await frame.locator('#continue').click();
    await arrive(page);
    await expect(page.locator('#scores')).toBeFocused();
});

test('raises no error as the page is left and gone back to', async ({ page }) => {
    const errors = errorsOf(page);
    await openWithFrames(page, '<iframe title="Card" src="/card.html"></iframe>');
    await expect(page.frameLocator('iframe[title="Card"]').locator('#card')).toBeAttached();
    // The page left goes at the commit, but Chromium is still attaching the next page then, and a
    // goBack asked before it is attached fails with no active page. Its document is parsed only
    // after its scripts come through the test's routes, by which time Chromium has long attached
    // it.
    await page.goto(`${ORIGIN}/away`, { waitUntil: 'domcontentloaded' });
    await page.goBack({ waitUntil: 'commit' });
    await page.waitForFunction(() => 'ready' in window);
    await page.clock.runFor(100);
    expect(errors).toEqual([]);
});
