import { expect, type Page, test } from '@playwright/test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { Toast } from '../src/react.js';
import { bundle } from './bundle.js';
import { frames, hearing, servePage, stillClock, tabKey } from './page.js';

/*
 * The controls inside an open shadow root, as a widget drawn into a host page draws them: a refused
 * form whose field's error is found and said there, focus moved by an id there, and progress named
 * by a label there, with elements of the host page sharing those ids never reached, a toast that
 * hands focus back to a control there that focus came into it from, a dialog and a panel that hand
 * focus back from a button inside a shadow tree within them, a dialog that keeps focus where
 * autofocus in a shadow tree within it took it, and opens on its title where it took none, and a
 * toast that takes focus off one where nothing on its list takes it, holds past its wait while
 * focus is on one, and keeps where focus was before its first message as a second comes while focus
 * is on one. A toast drawn inside a shadow root takes focus off a button slotted into it from the
 * light DOM, and a panel leaves an Escape that clears a search field inside a shadow tree within it
 * to that field and stays open, as it does on an Escape in a component whose shadow tree shares its
 * id and in one in it that marks its host as an open combobox. A file chosen in a field inside an
 * open shadow root that the view it brings removes, and files dropped on a drop zone there, bring
 * that view focus. On a page whose form is named host or assignedSlot, a part watched with focus
 * outside it and a dialog opening on its field or its title each return, since the walks out
 * through slots and shadow hosts stop at the document.
 */

const BODY = `<main><h1>Shop</h1><h2 id="title" tabindex="-1">The host's own title</h2>
<p id="name-error">The host's own words.</p>
<button type="button" id="next">The host's own button</button>
<p id="bar-label">The host's own label.</p>
<div id="widget"></div></main>`;

const SCRIPT = `import { attachForm, attachProgress, focusOnArrival, moveFocus } from './controls.js';
const root = document.querySelector('#widget').attachShadow({ mode: 'open' });
root.innerHTML = \`<form><label for="name">Name</label><input id="name" required>
<button type="submit">Save</button>
<button type="button" id="first">First</button><button type="button" id="next">Next</button></form>
<p id="bar-label">Saving the list</p><progress id="bar" aria-labelledby="bar-label" max="40" value="0"></progress>
<div class="line" role="log" aria-relevant="additions"></div>
<main id="home" tabindex="-1"><h2 id="title" tabindex="-1">Your list</h2><button type="button" id="go">Go</button></main>\`;
const line = root.querySelector('.line');
${hearing('.line', { root: 'root' })}attachForm(root.querySelector('form'), { status: line });
attachProgress(root.querySelector('#bar'), { status: line });
window.root = root;
window.moveFocus = moveFocus;
window.focusOnArrival = focusOnArrival;
window.ready = true;`;

type Shadowed = {
    heard: string[];
    root: ShadowRoot;
    moveFocus: (target: string) => void;
    focusOnArrival: (heading: string, options: object) => void;
};

const open = async (page: Page) => {
    await stillClock(page.clock);
    await servePage(page, { title: 'Shop', body: BODY, script: SCRIPT });
    await page.waitForFunction(() => 'ready' in window);
};

const heard = (page: Page) => page.evaluate(() => (window as unknown as Shadowed).heard);

test("refuses a form inside a shadow root and says its field's own error there", async ({
    page,
}) => {
    await open(page);
    await page.evaluate(() => {
        const { root } = window as unknown as Shadowed;
        const field = root.querySelector<HTMLInputElement>('#name');
        field?.focus();
        root.querySelector('form')?.requestSubmit();
    });
    await page.clock.runFor(300);
    expect(await heard(page)).toEqual(['Name: Error: Enter a value.']);
    expect(await page.evaluate(() => (window as unknown as Shadowed).root.activeElement?.id)).toBe(
        'name'
    );
    await expect(page.locator('main > #name-error')).toHaveText("The host's own words.");
});

test('moves focus by an id inside a shadow root, never to a host element sharing it', async ({
    page,
}) => {
    await open(page);
    await page.evaluate(() => {
        const shadowed = window as unknown as Shadowed;
        shadowed.root.querySelector<HTMLButtonElement>('#first')?.focus();
        shadowed.moveFocus('next');
    });
    await page.clock.runFor(100);
    expect(await page.evaluate(() => (window as unknown as Shadowed).root.activeElement?.id)).toBe(
        'next'
    );
    await expect(page.locator('main > #next')).not.toBeFocused();
});

test('names progress by a label inside a shadow root', async ({ page }) => {
    await open(page);
    await page.clock.runFor(3100);
    await page.evaluate(() => {
        const bar = (window as unknown as Shadowed).root.querySelector<HTMLProgressElement>('#bar');
        if (bar) bar.value = 40;
    });
    await page.clock.runFor(3100);
    expect(await heard(page)).toEqual(['Saving the list, 100%.']);
});

test("focuses a view's heading named by an id inside a shadow root on an arrival a press brought", async ({
    page,
}) => {
    await open(page);
    const go = page.locator('#widget').locator('#go');
    await go.click();
    await page.evaluate(() => {
        const shadowed = window as unknown as Shadowed;
        // From where focus is, which Safari leaves on the press's own ancestor rather than the button.
        shadowed.focusOnArrival('title', {});
    });
    await page.clock.runFor(100);
    expect(await page.evaluate(() => (window as unknown as Shadowed).root.activeElement?.id)).toBe(
        'title'
    );
});

test("falls back to the widget's own main content where a request's target is gone", async ({
    page,
}) => {
    await open(page);
    await page.evaluate(() => {
        const shadowed = window as unknown as Shadowed;
        shadowed.root.querySelector<HTMLButtonElement>('#first')?.focus();
        shadowed.moveFocus('gone');
    });
    await page.clock.runFor(100);
    expect(await page.evaluate(() => (window as unknown as Shadowed).root.activeElement?.id)).toBe(
        'home'
    );
});

test('hands focus back from a toast to the control inside a shadow root that focus came in from', async ({
    page,
    browserName,
}) => {
    await servePage(page, {
        title: 'Shop',
        body: `<main><h1>Shop</h1><div id="widget"></div></main>${renderToStaticMarkup(createElement(Toast))}`,
        script: `import { attachToast } from './controls.js';
const root = document.querySelector('#widget').attachShadow({ mode: 'open' });
root.innerHTML = '<button type="button" id="first">First</button><button type="button" id="inner">Inner</button>';
window.show = attachToast(document.querySelector('.dk-toast'));
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    const inner = page.locator('#widget #inner');
    await inner.focus();
    await page.evaluate(() => {
        const { show } = window as unknown as {
            show: (words: string, action: { label: string; onAction: () => void }) => void;
        };
        show('Your list is saved.', { label: 'Undo', onAction: () => undefined });
    });
    await page.keyboard.press(tabKey(browserName));
    await expect(page.getByRole('button', { name: 'Undo' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(inner).toBeFocused();
});

/** A custom element whose open shadow root holds a button, as a page's own button component. */
const SHADOW_BUTTON = `customElements.define('kit-button', class extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' }).innerHTML = '<button type="button"><slot></slot></button>';
    }
});`;

test('hands focus back from a dialog taken down with focus on a button inside a shadow tree in it', async ({
    page,
    browserName,
}) => {
    await servePage(page, {
        title: 'Shop',
        body: `<main><h1>Shop</h1><button type="button" id="opener">Share the list</button></main>
<dialog class="dk-dialog" aria-labelledby="share-title"><h2 id="share-title">Share the list</h2>
<input aria-label="Email" autofocus><kit-button>Send</kit-button></dialog>`,
        script: `import { attachDialog } from './controls.js';
${SHADOW_BUTTON}
const down = new AbortController();
const open = attachDialog(document.querySelector('dialog'), { signal: down.signal });
const opener = document.querySelector('#opener');
// A press that gives the button no focus, as Safari's does, so the browser's own close hands focus
// nowhere and focus goes back to the opener only as the kit hands it.
opener.addEventListener('mousedown', (event) => event.preventDefault());
opener.addEventListener('click', (event) => open(event));
window.takeDown = () => down.abort();
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    await page.locator('#opener').click();
    await expect(page.getByRole('textbox', { name: 'Email' })).toBeFocused();
    await page.keyboard.press(tabKey(browserName));
    await expect(page.locator('kit-button button')).toBeFocused();
    await page.evaluate(() => {
        (window as unknown as { takeDown: () => void }).takeDown();
    });
    await expect(page.locator('#opener')).toBeFocused();
});

test('hands focus back from a panel closed by Escape with focus on a button inside a shadow tree in it', async ({
    page,
    browserName,
}) => {
    await servePage(page, {
        title: 'Shop',
        body: `<main><h1>Shop</h1>
<button type="button" class="dk-button" id="opener" aria-expanded="false" aria-controls="share">Share</button>
<div class="dk-panel" id="share" hidden><h2 class="dk-panel-title">Share the list</h2>
<kit-button>Send</kit-button></div></main>`,
        script: `import { attachPanel } from './controls.js';
${SHADOW_BUTTON}
attachPanel(document.querySelector('#opener'));
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    await page.locator('#opener').click();
    await expect(page.locator('#share')).toBeVisible();
    await page.keyboard.press(tabKey(browserName));
    await expect(page.locator('kit-button button')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.locator('#share')).toBeHidden();
    await expect(page.locator('#opener')).toBeFocused();
});

for (const { width, fold } of [
    { width: 300, fold: '' },
    { width: 390, fold: ' dk-site-header-fold' },
])
    test(`closes a widget's site pages inside its shadow root when focus leaves them or a page is picked, at ${String(width)} wide${fold ? ' where the header folds' : ''}`, async ({
        page,
        browserName,
    }) => {
        await page.setViewportSize({ width, height: 900 });
        await servePage(page, {
            title: 'Shop',
            body: `<main><h1>Shop</h1><div id="widget"></div><a href="#after" id="after">After</a></main>`,
            script: `import { attachSitePages } from './controls.js';
const root = document.querySelector('#widget').attachShadow({ mode: 'open' });
root.innerHTML = \`<link rel="stylesheet" href="/kit.css">
<header class="dk-site-header${fold}"><a class="dk-site-brand" href="#home">Shop</a>
<nav aria-label="Site"><button type="button" class="dk-button dk-site-pages-button" popovertarget="pages">Pages</button>
<ul class="dk-pills" role="list" id="pages" popover><li><a class="dk-pill" href="#one">One</a></li>
<li><a class="dk-pill" href="#two">Two</a></li></ul></nav></header>
<a href="#inside" id="inside">Inside</a>\`;
attachSitePages(root.querySelector('.dk-site-pages-button'));
window.ready = true;`,
        });
        await page.waitForFunction(() => 'ready' in window);
        const tab = tabKey(browserName);
        const widget = page.locator('#widget');
        const button = widget.getByRole('button', { name: 'Pages' });
        const list = widget.locator('#pages');
        const isOpen = () => list.evaluate((element) => element.matches(':popover-open'));
        const open = async () => {
            await button.focus();
            await page.keyboard.press('Enter');
            await expect.poll(isOpen).toBe(true);
        };
        // Tab past the last page, to a link in the widget after the header.
        await open();
        for (let step = 0; step < 3; step += 1) await page.keyboard.press(tab);
        await expect(widget.locator('#inside')).toBeFocused();
        expect(await isOpen()).toBe(false);
        // Tab through the pages leaves the list open, and Tab out of the widget closes it.
        await open();
        await page.keyboard.press(tab);
        await page.keyboard.press(tab);
        await expect(widget.getByRole('link', { name: 'Two' })).toBeFocused();
        expect(await isOpen()).toBe(true);
        await widget.locator('#inside').focus();
        await expect.poll(isOpen).toBe(false);
        // A page picked closes it.
        await open();
        await widget.getByRole('link', { name: 'One' }).click();
        await expect.poll(isOpen).toBe(false);
    });

test("opens and closes a widget's own panel inside its shadow root, apart from the page's panel with its id", async ({
    page,
}) => {
    const close = (name: string) =>
        `<div class="dk-close"><button type="button" class="dk-button dk-button-text dk-button-quiet"><span aria-hidden="true">×</span><span class="dk-visually-hidden">Close ${name}</span></button></div>`;
    await servePage(page, {
        title: 'Shop',
        body: `<main><h1>Shop</h1>
<button type="button" class="dk-button" id="page-tips" aria-expanded="false" aria-controls="tips">Page tips</button>
<div class="dk-panel" id="tips" hidden><h2 class="dk-panel-title">The page's tips</h2>${close("the page's tips")}</div>
<div id="widget"></div></main>`,
        script: `import { attachPanel } from './controls.js';
const root = document.querySelector('#widget').attachShadow({ mode: 'open' });
root.innerHTML = \`<link rel="stylesheet" href="/kit.css">
<button type="button" class="dk-button" id="widget-tips" aria-expanded="false" aria-controls="tips">Widget tips</button>
<div class="dk-panel" id="tips" hidden><h2 class="dk-panel-title">The widget's tips</h2>${close("the widget's tips")}</div>\`;
attachPanel(document.querySelector('#page-tips'));
attachPanel(root.querySelector('#widget-tips'));
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    const widget = page.locator('#widget');
    const pagePanel = page.locator('main > #tips');
    await widget.getByRole('button', { name: 'Widget tips' }).click();
    await expect(widget.getByRole('heading', { name: "The widget's tips" })).toBeVisible();
    await expect(widget.getByRole('button', { name: 'Widget tips' })).toHaveAttribute(
        'aria-expanded',
        'true'
    );
    await expect(pagePanel).toBeHidden();
    await expect(page.locator('#page-tips')).toHaveAttribute('aria-expanded', 'false');
    await widget.getByRole('button', { name: "Close the widget's tips" }).click();
    await expect(widget.getByRole('heading', { name: "The widget's tips" })).toBeHidden();
    await expect(widget.getByRole('button', { name: 'Widget tips' })).toBeFocused();
    await expect(widget.getByRole('button', { name: 'Widget tips' })).toHaveAttribute(
        'aria-expanded',
        'false'
    );
    // Escape inside the widget's panel closes it alone and hands focus back to its button.
    await widget.getByRole('button', { name: 'Widget tips' }).click();
    await widget.getByRole('button', { name: "Close the widget's tips" }).focus();
    await page.keyboard.press('Escape');
    await expect(widget.getByRole('heading', { name: "The widget's tips" })).toBeHidden();
    await expect(widget.getByRole('button', { name: 'Widget tips' })).toBeFocused();
    // The page's own button opens the page's panel alone.
    await page.locator('#page-tips').click();
    await expect(pagePanel).toBeVisible();
    await expect(widget.getByRole('heading', { name: "The widget's tips" })).toBeHidden();
});

test("leaves focus on the page's field a script moves it to as it closes a widget's panel under its button", async ({
    page,
}) => {
    await servePage(page, {
        title: 'Shop',
        body: `<main><h1>Shop</h1><input id="search" aria-label="Search"><div id="widget"></div></main>`,
        script: `import { attachPopover } from './controls.js';
const root = document.querySelector('#widget').attachShadow({ mode: 'open' });
root.innerHTML = \`<link rel="stylesheet" href="/kit.css">
<button type="button" class="dk-button" popovertarget="sizes">Sizes</button>
<div class="dk-panel dk-popover" id="sizes" popover role="group" aria-label="Filter by size" tabindex="-1">
<label class="dk-choice"><input type="checkbox" id="small"><span class="dk-choice-words">Small</span></label></div>\`;
attachPopover(root.querySelector('button'));
window.root = root;
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    const widget = page.locator('#widget');
    await widget.getByRole('button', { name: 'Sizes' }).click();
    await widget.getByRole('checkbox', { name: 'Small' }).focus();
    await page.evaluate(() => {
        (window as unknown as { root: ShadowRoot }).root
            .querySelector<HTMLElement>('#sizes')
            ?.hidePopover();
        document.querySelector<HTMLElement>('#search')?.focus();
    });
    await expect(widget.locator('#sizes')).toBeHidden();
    await page.evaluate(
        () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    );
    await expect(page.locator('#search')).toBeFocused();
});

test("hands focus back to a widget's button in its open menu from the page's body as its panel under the button closes with focus in it @no-webkit @no-firefox", async ({
    page,
}) => {
    await servePage(page, {
        title: 'Shop',
        body: `<main><h1>Shop</h1><div id="widget"></div></main>`,
        script: `import { attachPopover } from './controls.js';
const root = document.querySelector('#widget').attachShadow({ mode: 'open' });
root.innerHTML = \`<link rel="stylesheet" href="/kit.css">
<button type="button" class="dk-button" popovertarget="filters">Filters</button>
<div class="dk-panel dk-popover" id="filters" popover role="group" aria-label="Filters" tabindex="-1">
<button type="button" class="dk-button" popovertarget="sizes">Sizes</button>
<div class="dk-panel dk-popover" id="sizes" popover role="group" aria-label="Filter by size" tabindex="-1">
<label class="dk-choice"><input type="checkbox" id="small"><span class="dk-choice-words">Small</span></label></div></div>\`;
attachPopover(root.querySelector('[popovertarget="filters"]'));
attachPopover(root.querySelector('[popovertarget="sizes"]'));
window.root = root;
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    const widget = page.locator('#widget');
    await widget.getByRole('button', { name: 'Filters' }).click();
    await widget.getByRole('button', { name: 'Sizes' }).click();
    await widget.getByRole('checkbox', { name: 'Small' }).focus();
    // Focus falls to the page's body before the panel's toggle, as Firefox drops it there.
    await page.evaluate(() => {
        const { root } = window as unknown as { root: ShadowRoot };
        root.querySelector<HTMLElement>('#sizes')?.hidePopover();
        (root.activeElement as HTMLElement | null)?.blur();
    });
    await expect(widget.locator('#sizes')).toBeHidden();
    await expect(widget.locator('#filters')).toBeVisible();
    await page.evaluate(
        () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    );
    await expect(widget.getByRole('button', { name: 'Sizes' })).toBeFocused();
});

test.describe('on a touch screen', () => {
    test.use({ hasTouch: true });

    test("leaves focus off a widget's button as a tap on the page's words outside it closes its panel", async ({
        page,
    }) => {
        await servePage(page, {
            title: 'Shop',
            body: `<main><h1>Shop</h1><p id="words">Free returns on every order.</p><div id="widget"></div></main>`,
            script: `import { attachPopover } from './controls.js';
const root = document.querySelector('#widget').attachShadow({ mode: 'open' });
root.innerHTML = \`<link rel="stylesheet" href="/kit.css">
<button type="button" class="dk-button" popovertarget="sizes">Sizes</button>
<div class="dk-panel dk-popover" id="sizes" popover role="group" aria-label="Filter by size" tabindex="-1">
<label class="dk-choice"><input type="checkbox" id="small"><span class="dk-choice-words">Small</span></label></div>\`;
attachPopover(root.querySelector('button'));
window.ready = true;`,
        });
        await page.waitForFunction(() => 'ready' in window);
        const widget = page.locator('#widget');
        await widget.getByRole('button', { name: 'Sizes' }).tap();
        await widget.getByRole('checkbox', { name: 'Small' }).focus();
        const words = await page.locator('#words').boundingBox();
        await page.touchscreen.tap((words?.x ?? 0) + 10, (words?.y ?? 0) + 5);
        await expect(widget.locator('#sizes')).toBeHidden();
        await page.evaluate(
            () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
        );
        await expect(widget.getByRole('button', { name: 'Sizes' })).not.toBeFocused();
    });
});

/** A page with a widget whose open shadow root holds a panel's button, drawn by the script given. */
const openWidget = async (page: Page, script: string, after = '') => {
    await servePage(page, {
        title: 'Shop',
        body: `<main><h1>Shop</h1><div id="widget"></div>${after}</main>`,
        script: `import { attachPanel } from './controls.js';
const root = document.querySelector('#widget').attachShadow({ mode: 'open' });
window.root = root;
window.attachPanel = attachPanel;
${script}
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
};

type Widget = {
    root: ShadowRoot;
    attachPanel: (button: HTMLButtonElement) => { detach: () => void };
};

/** Opens the widget's panel, marks its button off and closes it by its Close. */
const closeWithButtonOff = async (page: Page) => {
    const widget = page.locator('#widget');
    await widget.getByRole('button', { name: 'Tips' }).click();
    await expect(widget.getByRole('heading', { name: 'Tips' })).toBeVisible();
    await page.evaluate(() => {
        (window as unknown as Widget).root
            .querySelector('#opener')
            ?.setAttribute('aria-disabled', 'true');
    });
    await widget.getByRole('button', { name: 'Close the tips' }).click();
    await expect(widget.getByRole('heading', { name: 'Tips' })).toBeHidden();
};

test("hands focus on past a widget to the page's next control as its panel closes with its button off", async ({
    page,
}) => {
    await openWidget(
        page,
        `root.innerHTML = \`<link rel="stylesheet" href="/kit.css">
<button type="button" class="dk-button" id="opener" aria-expanded="false" aria-controls="tips">Tips</button>
<div class="dk-panel" id="tips" hidden><h2 class="dk-panel-title">Tips</h2><div class="dk-close"><button type="button" class="dk-button dk-button-text dk-button-quiet">Close the tips</button></div></div>\`;
attachPanel(root.querySelector('#opener'));`,
        '<button type="button" id="after">After the widget</button>'
    );
    await closeWithButtonOff(page);
    await expect(page.locator('#after')).toBeFocused();
});

test("hands focus to the app frame's body around a widget as its panel closes with nothing nearer, where the app is a component", async ({
    page,
}) => {
    // An app drawn by a component of its own, its frame inside the component's shadow root, and a
    // widget in the app's body with a panel in its own shadow root, and nothing after the panel.
    await servePage(page, {
        title: 'Shop',
        body: '<div id="shell"></div>',
        script: `import { attachPanel } from './controls.js';
const shell = document.querySelector('#shell').attachShadow({ mode: 'open' });
shell.innerHTML = '<link rel="stylesheet" href="/kit.css"><div class="dk-app"><main class="dk-app-body" id="app-body" tabindex="0"><div id="widget"></div></main></div>';
const root = shell.querySelector('#widget').attachShadow({ mode: 'open' });
root.innerHTML = \`<link rel="stylesheet" href="/kit.css">
<button type="button" class="dk-button" id="opener" aria-expanded="false" aria-controls="tips">Tips</button>
<div class="dk-panel" id="tips" hidden><h2 class="dk-panel-title">Tips</h2><div class="dk-close"><button type="button" class="dk-button dk-button-text dk-button-quiet">Close the tips</button></div></div>\`;
attachPanel(root.querySelector('#opener'));
window.root = root;
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    await closeWithButtonOff(page);
    await expect(page.locator('#app-body')).toBeFocused();
});

/** An app drawn by a component, with a widget in the app's body, drawn as the case gives. */
const openApp = async (page: Page, shell: string, light = '') => {
    await servePage(page, {
        title: 'Shop',
        body: `<div id="shell">${light}</div>`,
        script: `import { attachPanel } from './controls.js';
const shell = document.querySelector('#shell').attachShadow({ mode: 'open' });
shell.innerHTML = ${JSON.stringify(shell)};
const root = (shell.querySelector('#widget') ?? document.querySelector('#widget')).attachShadow({ mode: 'open' });
root.innerHTML = \`<link rel="stylesheet" href="/kit.css">\${window.own ?? ''}
<button type="button" class="dk-button" id="opener" aria-expanded="false" aria-controls="tips">Tips</button>
<div class="dk-panel" id="tips" hidden><h2 class="dk-panel-title">Tips</h2><div class="dk-close"><button type="button" class="dk-button dk-button-text dk-button-quiet">Close the tips</button></div></div>\`;
attachPanel(root.querySelector('#opener'));
window.root = root;
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
};

const APP =
    '<link rel="stylesheet" href="/kit.css"><div class="dk-app"><main class="dk-app-body" id="app-body" tabindex="0">';

test("hands focus to the app frame's body around a widget slotted into an app a component draws", async ({
    page,
}) => {
    await openApp(page, `${APP}<slot></slot></main></div>`, '<div id="widget"></div>');
    await closeWithButtonOff(page);
    await expect(page.locator('#app-body')).toBeFocused();
});

test("passes over a widget's own main content that takes no focus to the app frame's body around it", async ({
    page,
}) => {
    await page.addInitScript(() => {
        (window as unknown as { own: string }).own = '<main id="own">The widget</main>';
    });
    await openApp(page, `${APP}<div id="widget"></div></main></div>`);
    await closeWithButtonOff(page);
    await expect(page.locator('#app-body')).toBeFocused();
});

/** A widget's panel and button with a slot after the panel, for the page's own controls. */
const SLOTTED = `root.innerHTML = \`<link rel="stylesheet" href="/kit.css">
<button type="button" class="dk-button" id="opener" aria-expanded="false" aria-controls="tips">Tips</button>
<div class="dk-panel" id="tips" hidden><h2 class="dk-panel-title">Tips</h2><div class="dk-close"><button type="button" class="dk-button dk-button-text dk-button-quiet">Close the tips</button></div></div><slot></slot>\`;
attachPanel(root.querySelector('#opener'));`;

test("hands focus on to the page's button slotted into the widget after its panel, as its panel closes with its button off", async ({
    page,
}) => {
    await servePage(page, {
        title: 'Shop',
        body: '<main><h1>Shop</h1><div id="widget"><button type="button" id="slotted">Slotted after the panel</button></div><button type="button" id="after">After the widget</button></main>',
        script: `import { attachPanel } from './controls.js';
const root = document.querySelector('#widget').attachShadow({ mode: 'open' });
window.root = root;
${SLOTTED}
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    await closeWithButtonOff(page);
    await expect(page.locator('#slotted')).toBeFocused();
});

test('hands focus on to the control after a panel slotted through two widgets, never one before it', async ({
    page,
}) => {
    // The page slots a button and the widget into an outer widget, whose shadow root passes its
    // slot on into an inner widget's slot, and nothing follows the widget there.
    await servePage(page, {
        title: 'Shop',
        body: '<main><h1>Shop</h1><div id="outer"><button type="button" id="before">Before the panel</button><div id="widget"></div></div><button type="button" id="after">After both</button></main>',
        script: `import { attachPanel } from './controls.js';
const outer = document.querySelector('#outer').attachShadow({ mode: 'open' });
outer.innerHTML = '<div id="inner"><slot></slot></div>';
outer.querySelector('#inner').attachShadow({ mode: 'open' }).innerHTML = '<p>Inner</p><slot></slot>';
const root = document.querySelector('#widget').attachShadow({ mode: 'open' });
window.root = root;
${SLOTTED}
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    await closeWithButtonOff(page);
    await expect(page.locator('#after')).toBeFocused();
});

test('stops at a following widget whose closed shadow root takes focus for it, as a panel closes with its button off', async ({
    page,
}) => {
    await servePage(page, {
        title: 'Shop',
        body: '<main><h1>Shop</h1><div id="widget"></div><pay-field id="pay"></pay-field><button type="button" id="after">After the field</button></main>',
        script: `import { attachPanel } from './controls.js';
customElements.define('pay-field', class extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'closed', delegatesFocus: true }).innerHTML =
            '<label>Card <input id="card"></label>';
    }
});
const root = document.querySelector('#widget').attachShadow({ mode: 'open' });
window.root = root;
${SLOTTED}
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    await closeWithButtonOff(page);
    await expect(page.locator('#pay')).toBeFocused();
});

test('stops at a frame that follows the panel, as Tab does, as a panel closes with its button off', async ({
    page,
}) => {
    await servePage(page, {
        title: 'Shop',
        body: '<main><h1>Shop</h1><div id="widget"></div><iframe title="Map" srcdoc="<p>A map</p>"></iframe><button type="button" id="after">After the map</button></main>',
        script: `import { attachPanel } from './controls.js';
const root = document.querySelector('#widget').attachShadow({ mode: 'open' });
window.root = root;
${SLOTTED}
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    await closeWithButtonOff(page);
    await expect(page.locator('iframe')).toBeFocused();
});

test("stops at a closed details' summary that follows the panel, passing over what it hides, as a panel closes with its button off", async ({
    page,
}) => {
    await servePage(page, {
        title: 'Shop',
        body: '<main><h1>Shop</h1><div id="widget"></div><details><summary id="more">More</summary><button type="button" id="hidden-inside">Inside the details</button></details><button type="button" id="after">After the details</button></main>',
        script: `import { attachPanel } from './controls.js';
const root = document.querySelector('#widget').attachShadow({ mode: 'open' });
window.root = root;
${SLOTTED}
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    await closeWithButtonOff(page);
    await expect(page.locator('#more')).toBeFocused();
});

test("hands focus on into a following widget's open shadow root, as a panel closes with its button off", async ({
    page,
}) => {
    await servePage(page, {
        title: 'Shop',
        body: '<main><h1>Shop</h1><div id="widget"></div><div id="next-widget"></div><button type="button" id="after">After both widgets</button></main>',
        script: `import { attachPanel } from './controls.js';
const root = document.querySelector('#widget').attachShadow({ mode: 'open' });
window.root = root;
${SLOTTED}
document.querySelector('#next-widget').attachShadow({ mode: 'open' }).innerHTML =
    '<p>The next widget</p><button type="button" id="inside">Inside the next widget</button>';
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    await closeWithButtonOff(page);
    await expect(page.locator('#next-widget').locator('#inside')).toBeFocused();
});

test("opens a widget's panel from a button attached before the widget put it beside the panel", async ({
    page,
}) => {
    await openWidget(
        page,
        `const button = document.createElement('button');
Object.assign(button, { type: 'button', id: 'opener', textContent: 'Tips' });
button.setAttribute('aria-expanded', 'false');
button.setAttribute('aria-controls', 'tips');
attachPanel(button);
root.innerHTML = '<div id="tips" hidden><a href="#deal">How to deal</a></div>';
root.prepend(button);`
    );
    const widget = page.locator('#widget');
    await widget.getByRole('button', { name: 'Tips' }).click();
    await expect(widget.getByRole('link', { name: 'How to deal' })).toBeVisible();
});

test("opens the page's panel from a button moved out of a widget, taken down and attached again", async ({
    page,
}) => {
    await openWidget(
        page,
        `root.innerHTML = \`<button type="button" id="opener" aria-expanded="false" aria-controls="tips">Tips</button>
<div id="tips" hidden><a href="#deal">The widget's tips</a></div>\`;
window.first = attachPanel(root.querySelector('#opener'));`,
        '<div id="page-tips"></div>'
    );
    await page.evaluate(() => {
        const { root, attachPanel } = window as unknown as Widget;
        const button = root.querySelector<HTMLButtonElement>('#opener');
        const panel = root.querySelector('#tips');
        if (!button || !panel) throw new Error('expected the widget');
        (window as unknown as { first: { detach: () => void } }).first.detach();
        // The button and its panel move out to the page, and the button is attached again there.
        document.querySelector('#page-tips')?.append(button, panel);
        attachPanel(button);
    });
    await page.locator('#page-tips').getByRole('button', { name: 'Tips' }).click();
    await expect(
        page.locator('#page-tips').getByRole('link', { name: "The widget's tips" })
    ).toBeVisible();
});

test("starts a widget's panel as a button drawn again says, once the one before it left the widget and was taken down", async ({
    page,
}) => {
    await openWidget(
        page,
        `root.innerHTML = \`<button type="button" id="first" aria-expanded="false" aria-controls="tips">Tips</button>
<div id="tips" hidden><a href="#deal">How to deal</a></div>\`;
window.first = attachPanel(root.querySelector('#first'));`
    );
    await page.evaluate(() => {
        const { root, attachPanel } = window as unknown as Widget;
        const first = root.querySelector<HTMLButtonElement>('#first');
        first?.remove();
        (window as unknown as { first: { detach: () => void } }).first.detach();
        const again = root.ownerDocument.createElement('button');
        Object.assign(again, { type: 'button', id: 'again', textContent: 'Tips' });
        again.setAttribute('aria-expanded', 'true');
        again.setAttribute('aria-controls', 'tips');
        root.prepend(again);
        attachPanel(again);
    });
    await expect(page.locator('#widget').getByRole('link', { name: 'How to deal' })).toBeVisible();
    await expect(page.locator('#widget').getByRole('button', { name: 'Tips' })).toHaveAttribute(
        'aria-expanded',
        'true'
    );
});

/** Shows a message on the toast a page has attached, with no action. */
const showToast = (page: Page, words: string) =>
    page.evaluate((said) => {
        (window as unknown as { show: (words: string) => void }).show(said);
    }, words);

/**
 * Notes where focus is as the next key is handled, followed into shadow roots, since an engine
 * moves focus off a hidden button on its own only some frames later, if at all.
 */
const noteFocusOnKey = (page: Page) =>
    page.evaluate(() => {
        const seen = window as unknown as { left?: string | undefined };
        window.addEventListener(
            'keydown',
            () => {
                let active = document.activeElement;
                while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
                seen.left = active?.localName;
            },
            { once: true }
        );
    });

const focusOnKey = (page: Page) =>
    page.evaluate(() => (window as unknown as { left?: string }).left);

/**
 * A toast whose buttons hold a page's own button component, which the page hides with the toast,
 * on a still clock, and a main that takes no focus.
 */
const openShadowToast = async (page: Page) => {
    await stillClock(page.clock);
    await servePage(page, {
        title: 'Shop',
        css: '.dk-toast:not([data-shown]) kit-button { display: none; }',
        body: `<main><h1>Shop</h1><button type="button" id="save">Save</button></main>${renderToStaticMarkup(
            createElement(Toast)
        )}`,
        script: `import { attachToast } from './controls.js';
${SHADOW_BUTTON}
document
    .querySelector('.dk-toast-buttons')
    .append(Object.assign(document.createElement('kit-button'), { textContent: 'Share' }));
window.show = attachToast(document.querySelector('.dk-toast'));
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
};

test('takes focus out of a toast dismissed from a button inside a shadow tree in it where nothing on its list takes focus', async ({
    page,
}) => {
    await openShadowToast(page);
    await page.locator('#save').focus();
    await showToast(page, 'Your list is saved.');
    await page.evaluate(() => document.querySelector('#save')?.remove());
    const share = page.locator('kit-button button');
    await share.focus();
    await expect(share).toBeFocused();
    await noteFocusOnKey(page);
    await page.keyboard.press('Escape');
    await expect(page.locator('.dk-toast-message')).toHaveText('');
    expect(await focusOnKey(page)).toBe('body');
    await expect(page.locator('body')).toBeFocused();
});

test('holds a toast with no action past its wait while focus is on a button inside a shadow tree in it', async ({
    page,
}) => {
    await openShadowToast(page);
    await showToast(page, 'Your list is saved.');
    // From the toast's own Close, so focus leaves a control of the toast's for the one inside it.
    await page.locator('.dk-toast-close').focus();
    const share = page.locator('kit-button button');
    await share.focus();
    await expect(share).toBeFocused();
    await page.clock.runFor(6000);
    await expect(page.locator('.dk-toast')).toHaveAttribute('data-shown', '');
    await expect(page.locator('.dk-toast-message')).toHaveText('Your list is saved.');
});

test('hands focus back to where it was before the first message where a second comes while focus is on a button inside a shadow tree in the toast', async ({
    page,
}) => {
    await openShadowToast(page);
    await page.locator('#save').focus();
    await showToast(page, 'Your list is saved.');
    // Focus comes into the toast from nowhere, so it goes back to where it was as a message came.
    await page.evaluate(() => {
        (document.activeElement as HTMLElement | null)?.blur();
    });
    const share = page.locator('kit-button button');
    await share.focus();
    await expect(share).toBeFocused();
    await showToast(page, 'Your list is shared.');
    await page.keyboard.press('Escape');
    await expect(page.locator('.dk-toast-message')).toHaveText('');
    await expect(page.locator('#save')).toBeFocused();
});

test('takes focus out of a toast inside a shadow root dismissed from a button slotted into it from the light DOM', async ({
    page,
}) => {
    // The widget draws the toast in its shadow root and the page slots its own button into the
    // toast's buttons, and the widget has nothing else that takes focus.
    await stillClock(page.clock);
    await servePage(page, {
        title: 'Shop',
        body: '<main><h1>Shop</h1><div id="widget"><button type="button" slot="more">Share</button></div></main>',
        script: `import { attachToast } from './controls.js';
const root = document.querySelector('#widget').attachShadow({ mode: 'open' });
root.innerHTML = ${JSON.stringify(renderToStaticMarkup(createElement(Toast)))};
root.querySelector('.dk-toast-buttons')
    .append(Object.assign(document.createElement('slot'), { name: 'more' }));
window.show = attachToast(root.querySelector('.dk-toast'));
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    await showToast(page, 'Your list is saved.');
    const share = page.getByRole('button', { name: 'Share' });
    await share.focus();
    await expect(share).toBeFocused();
    await noteFocusOnKey(page);
    await page.keyboard.press('Escape');
    await expect(page.locator('#widget .dk-toast-message')).toHaveText('');
    expect(await focusOnKey(page)).toBe('body');
    await expect(page.locator('body')).toBeFocused();
});

test('leaves a panel open on Escape that clears a search field inside a shadow tree in it', async ({
    page,
    browserName,
}) => {
    await servePage(page, {
        title: 'Shop',
        body: `<main><h1>Shop</h1>
<button type="button" class="dk-button" id="opener" aria-expanded="false" aria-controls="find">Find</button>
<div class="dk-panel" id="find" hidden><h2 class="dk-panel-title">Find a list</h2>
<kit-search></kit-search></div></main>`,
        script: `import { attachPanel } from './controls.js';
customElements.define('kit-search', class extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' }).innerHTML = '<input type="search" aria-label="Search">';
    }
});
attachPanel(document.querySelector('#opener'));
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    await page.locator('#opener').click();
    const search = page.locator('kit-search input');
    await search.fill('weekly');
    await page.keyboard.press('Escape');
    // The WebKit the tests run in leaves a search field's words on Escape, as the field's own way.
    if (browserName !== 'webkit') await expect(search).toHaveValue('');
    await frames(page);
    await expect(page.locator('#find')).toBeVisible();
    await expect(search).toBeFocused();
});

/** An open panel, with a component of the page's own whose open shadow root holds what is given. */
const openPanelBeside = async (page: Page, component: string, inside: string, host: string) => {
    await servePage(page, {
        title: 'Shop',
        body: `<main><h1>Shop</h1>
<button type="button" class="dk-button" id="opener" aria-expanded="false" aria-controls="share">Share</button>
<div class="dk-panel" id="share" hidden><h2 class="dk-panel-title">Share the list</h2>${inside}</div>
${host}</main>`,
        script: `import { attachPanel } from './controls.js';
customElements.define('kit-field', class extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' }).innerHTML = ${JSON.stringify(component)};
    }
});
attachPanel(document.querySelector('#opener'));
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    await page.locator('#opener').click();
    await expect(page.locator('main > #share')).toBeVisible();
};

test("leaves a panel open on Escape in a component whose shadow tree shares the panel's id", async ({
    page,
}) => {
    await openPanelBeside(
        page,
        '<div id="share"><input aria-label="Note"></div>',
        '<p>Send it to a friend.</p>',
        '<kit-field></kit-field>'
    );
    const note = page.locator('kit-field input');
    await note.focus();
    await page.keyboard.press('Escape');
    await frames(page);
    await expect(page.locator('main > #share')).toBeVisible();
    await expect(note).toBeFocused();
});

test('leaves a panel open on Escape in a component in it that marks its host as an open combobox', async ({
    page,
}) => {
    await openPanelBeside(
        page,
        '<input aria-label="Friend">',
        '<kit-field role="combobox" aria-expanded="true" aria-label="Friend"></kit-field>',
        ''
    );
    const friend = page.locator('kit-field input');
    await friend.focus();
    await page.keyboard.press('Escape');
    await frames(page);
    await expect(page.locator('main > #share')).toBeVisible();
    await expect(friend).toBeFocused();
});

/** A widget whose shadow root is closed, kept on the window for the test, as its own script holds it. */
const openClosed = async (page: Page, inner: string, script: string, body = '') => {
    await page.setViewportSize({ width: 300, height: 700 });
    await servePage(page, {
        title: 'Shop',
        body: `<main><h1 id="page-heading" tabindex="-1">Shop</h1>${body}<div id="widget"></div></main>`,
        script: `import { attachDialog, attachPanel, attachThemeSwitch, focusOnArrival, moveFocus } from './controls.js';
const root = document.querySelector('#widget').attachShadow({ mode: 'closed' });
root.innerHTML = ${JSON.stringify(`<link rel="stylesheet" href="/kit.css">${inner}`)};
window.closedRoot = root;
${script}
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
};

/** What has focus inside the closed root, by its id, or nothing. */
const closedActive = (page: Page) =>
    page.evaluate(
        () => (window as unknown as { closedRoot: ShadowRoot }).closedRoot.activeElement?.id ?? null
    );

/** Presses the element of the closed root with the id given, by pointer, at its middle. */
const pressClosed = async (page: Page, id: string) => {
    const { x, y } = await page.evaluate((given) => {
        const element = (window as unknown as { closedRoot: ShadowRoot }).closedRoot.getElementById(
            given
        ) as HTMLElement;
        const { left, top, width, height } = element.getBoundingClientRect();
        return { x: left + width / 2, y: top + height / 2 };
    }, id);
    await page.mouse.click(x, y);
};

test("lands a request a widget's own button in a closed shadow root asks with itself as where focus was", async ({
    page,
}) => {
    await openClosed(
        page,
        '<button type="button" id="ask">Ask</button><input id="field" aria-label="Field">',
        `const ask = root.getElementById('ask');
ask.addEventListener('click', () => moveFocus(root.getElementById('field'), { from: ask }));`
    );
    // Focused by the widget's own script first, as a keyboard would, so the press starts from it.
    await page.evaluate(() => {
        (window as unknown as { closedRoot: ShadowRoot }).closedRoot.getElementById('ask')?.focus();
    });
    await page.keyboard.press('Enter');
    await expect.poll(() => closedActive(page)).toBe('field');
});

test("focuses the page's heading before a widget's after it, where one press brings both views", async ({
    page,
}) => {
    await openClosed(
        page,
        '<h2 id="widget-heading" tabindex="-1">The widget</h2>',
        `document.querySelector('#bring').addEventListener('click', () => {
    // The widget's view is asked first, so only the order the page draws them puts the page's first.
    focusOnArrival(root.getElementById('widget-heading'), {});
    focusOnArrival(document.querySelector('#page-heading'), {});
});`,
        '<button type="button" id="bring">Bring both</button>'
    );
    await page.locator('#bring').click();
    await expect(page.locator('#page-heading')).toBeFocused();
});

test('opens a theme switch inside a closed shadow root by a press, with focus on the chosen choice', async ({
    page,
}) => {
    await openClosed(
        page,
        `<div class="dk-strip-tools"><div class="dk-theme-switch" hidden><span class="dk-theme-switch-name" id="theme-name">Theme</span>
<button type="button" class="dk-theme-switch-button" id="theme-button" aria-labelledby="theme-name theme-button" aria-expanded="false" aria-controls="theme-choices">System</button>
<div class="dk-theme-switch-choices" id="theme-choices" role="radiogroup" aria-labelledby="theme-name">${[
            'system',
            'light',
            'dark',
        ]
            .map(
                (value) =>
                    `<label class="dk-theme-switch-choice"><input type="radio" name="theme" value="${value}" id="${value}"><span>${value}</span></label>`
            )
            .join('')}</div></div></div>`,
        `attachThemeSwitch(root.querySelector('.dk-theme-switch'));`
    );
    await pressClosed(page, 'theme-button');
    await expect.poll(() => closedActive(page)).toBe('system');
    expect(
        await page.evaluate(() =>
            (window as unknown as { closedRoot: ShadowRoot }).closedRoot
                .getElementById('theme-button')
                ?.getAttribute('aria-expanded')
        )
    ).toBe('true');
});

const DIALOG = (actions: string) =>
    `<button type="button" id="opener">Edit</button><button type="button" id="row">The new row</button>
<dialog class="dk-dialog" id="edit" aria-labelledby="edit-title"><h2 class="dk-dialog-title" id="edit-title" tabindex="-1">Edit the round</h2>${actions}</dialog>`;

test("lands a request a dialog's own button in a closed shadow root asks with itself as where focus was, as it closes the dialog", async ({
    page,
}) => {
    await openClosed(
        page,
        DIALOG('<button type="button" id="save" autofocus>Save</button>'),
        `const dialog = root.getElementById('edit');
const ask = attachDialog(dialog);
root.getElementById('opener').addEventListener('click', ask);
const save = root.getElementById('save');
save.addEventListener('click', () => {
    moveFocus(root.getElementById('row'), { from: save });
    dialog.close();
});`
    );
    await page.evaluate(() => {
        (window as unknown as { closedRoot: ShadowRoot }).closedRoot
            .getElementById('opener')
            ?.focus();
    });
    await page.keyboard.press('Enter');
    await expect.poll(() => closedActive(page)).toBe('save');
    await page.keyboard.press('Enter');
    await expect.poll(() => closedActive(page)).toBe('row');
});

test('moves focus off the corner Close to the first field of a dialog in a closed shadow root as it opens', async ({
    page,
}) => {
    await openClosed(
        page,
        DIALOG(
            '<div class="dk-close"><button type="button" class="dk-button" id="close" autofocus>Close</button></div><input id="first" aria-label="First"><input id="second" aria-label="Second">'
        ),
        `const ask = attachDialog(root.getElementById('edit'));
root.getElementById('opener').addEventListener('click', ask);`
    );
    await page.evaluate(() => {
        (window as unknown as { closedRoot: ShadowRoot }).closedRoot
            .getElementById('opener')
            ?.focus();
    });
    await page.keyboard.press('Enter');
    await expect.poll(() => closedActive(page)).toBe('first');
});

/**
 * A dialog whose title has `tabindex="-1"` and a corner Close, holding the host given after a
 * field, attached as the page loads with the host's open shadow root drawn as the script gives.
 */
const openAsked = async (page: Page, host: string, shadow: string) => {
    await servePage(page, {
        title: 'Shop',
        body: `<main><h1>Shop</h1><button type="button" id="opener">Edit</button></main>
<dialog class="dk-dialog" id="edit" aria-labelledby="edit-title"><h2 class="dk-dialog-title" id="edit-title" tabindex="-1">Edit the round</h2>
<form class="dk-close" method="dialog"><button type="submit" class="dk-button" id="close">Close</button></form>
<input id="before" aria-label="Before">${host}</dialog>`,
        script: `import { attachDialog } from './controls.js';
${shadow}
document.querySelector('#opener').addEventListener('click', attachDialog(document.querySelector('#edit')));
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    await page.locator('#opener').click();
    await expect(page.locator('#edit')).toBeVisible();
};

/** What has focus, by its id, read down through open shadow roots. */
const deepFocus = (page: Page) =>
    page.evaluate(() => {
        let active = document.activeElement;
        while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
        return active?.id ?? null;
    });

test('keeps focus on a field inside a shadow root in a dialog that took its autofocus, and opens on the title where the engine did not', async ({
    page,
    browserName,
}) => {
    await openAsked(
        page,
        '<span id="host"></span>',
        `document.querySelector('#host').attachShadow({ mode: 'open' }).innerHTML = '<input id="inside" aria-label="Inside" autofocus>';`
    );
    // Only Chromium looks inside a shadow root for autofocus as a dialog opens.
    await expect
        .poll(() => deepFocus(page))
        .toBe(browserName === 'chromium' ? 'inside' : 'edit-title');
});

test('keeps focus inside a host that delegates focus and carries autofocus in a dialog that took it, and opens on the title where the engine did not', async ({
    page,
    browserName,
}) => {
    await openAsked(
        page,
        '<span id="host" autofocus></span>',
        `document.querySelector('#host').attachShadow({ mode: 'open', delegatesFocus: true }).innerHTML = '<input id="inside" aria-label="Inside">';`
    );
    // WebKit and Firefox take autofocus on a host that delegates focus as a dialog opens.
    await expect
        .poll(() => deepFocus(page))
        .toBe(browserName === 'chromium' ? 'edit-title' : 'inside');
});

test("lands a page's request after a panel in a closed shadow root hands focus back to its button", async ({
    page,
}) => {
    await openClosed(
        page,
        `<button type="button" class="dk-button" id="opener" aria-expanded="true" aria-controls="tips">Tips</button>
<div class="dk-panel" id="tips"><a href="#deal" id="deal">How to deal</a></div>`,
        `window.tips = attachPanel(root.getElementById('opener'));
document.querySelector('#ask').addEventListener('click', () => {
    moveFocus('page-heading');
    window.tips.set(false);
});`,
        '<button type="button" id="ask">Ask</button>'
    );
    await page.locator('#ask').click();
    await expect(page.locator('#page-heading')).toBeFocused();
});

test("focuses a title the page slots into a widget before the widget's own heading after it, where one press brings both", async ({
    page,
}) => {
    await servePage(page, {
        title: 'Shop',
        body: '<main><button type="button" id="bring">Bring both</button><div id="widget"><h2 id="title" tabindex="-1" slot="title">The title</h2></div></main>',
        script: `import { focusOnArrival } from './controls.js';
const root = document.querySelector('#widget').attachShadow({ mode: 'open' });
root.innerHTML = '<slot name="title"></slot><h3 id="section" tabindex="-1">A section</h3>';
document.querySelector('#bring').addEventListener('click', () => {
    focusOnArrival(root.getElementById('section'), {});
    focusOnArrival(document.querySelector('#title'), {});
});
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    await page.locator('#bring').click();
    await expect(page.locator('#title')).toBeFocused();
});

test('raises no error for a request whose where focus was sits in a fragment', async ({ page }) => {
    const errors: Error[] = [];
    page.on('pageerror', (error) => errors.push(error));
    await servePage(page, {
        title: 'Shop',
        body: '<main><h1 id="heading" tabindex="-1">Shop</h1></main>',
        script: `import { moveFocus } from './controls.js';
const kept = document.createDocumentFragment();
kept.append(document.createElement('button'));
moveFocus('heading', { from: kept.firstElementChild });
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
    await expect(page.locator('#heading')).toBeFocused();
    expect(errors).toEqual([]);
});

/**
 * A widget whose open shadow root holds a file field, which a file chosen removes six seconds
 * later, a drop zone, and the heading of the view either brings.
 */
const openFiles = async (page: Page) => {
    await stillClock(page.clock);
    await servePage(page, {
        title: 'Shop',
        body: '<main><h1>Shop</h1><div id="widget"></div></main>',
        script: `import { focusOnArrival } from './controls.js';
const root = document.querySelector('#widget').attachShadow({ mode: 'open' });
root.innerHTML = '<input type="file" id="list" aria-label="List">' +
    '<div id="drop">Drop a list here</div><h2 id="imported" tabindex="-1" hidden>Imported</h2>';
const imported = root.querySelector('#imported');
const show = (from) => {
    imported.hidden = false;
    focusOnArrival(imported, { from });
};
const list = root.querySelector('#list');
list.addEventListener('change', () => {
    setTimeout(() => {
        list.remove();
        // The field pressed, since the request is asked once the change that removed it is made.
        show(list);
    }, 6000);
});
const drop = root.querySelector('#drop');
drop.addEventListener('dragover', (event) => event.preventDefault());
drop.addEventListener('drop', (event) => {
    event.preventDefault();
    show();
});
window.ready = true;`,
    });
    await page.waitForFunction(() => 'ready' in window);
};

test('focuses the view a file chosen in a field inside an open shadow root brings as it removes the field, past five seconds', async ({
    page,
}) => {
    await openFiles(page);
    const chooser = page.waitForEvent('filechooser');
    await page.locator('#list').click();
    await (
        await chooser
    ).setFiles({
        name: 'list.csv',
        mimeType: 'text/csv',
        buffer: Buffer.from('Ana,12\n'),
    });
    await page.clock.runFor(6000);
    await expect(page.locator('#imported')).toBeVisible();
    await expect(page.locator('#list')).toHaveCount(0);
    await page.clock.runFor(100);
    await expect(page.locator('#imported')).toBeFocused();
});

test('focuses the view files dropped on a drop zone inside an open shadow root bring', async ({
    page,
}) => {
    await openFiles(page);
    await page.locator('#drop').evaluate((zone) => {
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(new File(['Ana,12\n'], 'list.csv', { type: 'text/csv' }));
        zone.dispatchEvent(
            new DragEvent('drop', { dataTransfer, bubbles: true, cancelable: true, composed: true })
        );
    });
    await expect(page.locator('#imported')).toBeVisible();
    await page.clock.runFor(100);
    await expect(page.locator('#imported')).toBeFocused();
});

test.describe('the page of hooks inside shadow roots', () => {
    let hooksPage = '';

    test.beforeAll(async () => {
        test.setTimeout(120_000);
        hooksPage = await bundle('closed-hooks-page.tsx');
    });

    /**
     * Opens the page of hooks inside shadow roots, with the errors it raises, and the markup given
     * added to its main content.
     */
    const openClosedHooks = async (page: Page, more = ''): Promise<Error[]> => {
        const errors: Error[] = [];
        page.on('pageerror', (error) => errors.push(error));
        await servePage(page, {
            title: 'Shop',
            body: `<main><h1>Shop</h1><div id="widget"></div><div id="fresh"></div><div id="open"></div>${more}</main>`,
            script: hooksPage,
        });
        await page.waitForFunction(
            () =>
                'ready' in window &&
                !!(window as unknown as { closedRoot: ShadowRoot }).closedRoot.getElementById(
                    'next'
                )
        );
        return errors;
    };

    /**
     * The shadow roots of the page of hooks: the closed widget the kit hears, a closed one it was
     * never handed, an open one, an open one inside the closed widget, and, where the page asks for
     * them, the open one whose field takes focus as it draws, the open one the page wrote, the open
     * one whose heading the kit reads focus through, and the open one in a frame the page wrote.
     */
    type HookRoot =
        | 'closedRoot'
        | 'freshRoot'
        | 'openRoot'
        | 'nestedRoot'
        | 'autoRoot'
        | 'earlyRoot'
        | 'readRoot'
        | 'frameRoot';

    /**
     * Focuses the control with the id given inside the root named, presses the key given on it,
     * Enter unless told otherwise, and waits two frames.
     */
    const pressInRoot = async (
        page: Page,
        id: string,
        root: HookRoot = 'closedRoot',
        key = 'Enter'
    ) => {
        await page.evaluate(
            ([given, which]) => {
                const control = (window as unknown as Record<string, ShadowRoot | undefined>)[
                    which
                ]?.getElementById(given);
                if (!control) throw new Error(`No ${given} in ${which}`);
                control.focus();
            },
            [id, root] as const
        );
        await page.keyboard.press(key);
        await page.evaluate(
            () =>
                new Promise((done) => {
                    requestAnimationFrame(() => requestAnimationFrame(done));
                })
        );
    };

    /** What has focus inside the root named, by its id. */
    const focusedInRoot = (page: Page, root: HookRoot = 'closedRoot') =>
        page.evaluate(
            (which) =>
                (window as unknown as Record<string, ShadowRoot>)[which]?.activeElement?.id ?? null,
            root
        );

    for (const [on, where] of [
        ['root-editor', 'an editable area'],
        ['root-off-drop', 'a drop zone that is off'],
    ] as const)
        test(`leaves focus in an editable area inside a closed shadow root as a picture dropped on ${where} there changes a view`, async ({
            page,
        }) => {
            await openClosedHooks(page);
            await page.evaluate((given) => {
                const { closedRoot } = window as unknown as { closedRoot: ShadowRoot };
                closedRoot.getElementById('root-editor')?.focus();
                const dataTransfer = new DataTransfer();
                dataTransfer.items.add(new File(['GIF89a'], 'photo.gif', { type: 'image/gif' }));
                closedRoot.getElementById(given)?.dispatchEvent(
                    new DragEvent('drop', {
                        dataTransfer,
                        bubbles: true,
                        cancelable: true,
                        composed: true,
                    })
                );
            }, on);
            await page.waitForFunction(
                () =>
                    (window as unknown as { closedRoot: ShadowRoot }).closedRoot.getElementById(
                        'drop-heading'
                    )?.textContent === 'Drops 1'
            );
            await page.evaluate(
                () =>
                    new Promise((done) => {
                        requestAnimationFrame(() => requestAnimationFrame(done));
                    })
            );
            expect(await focusedInRoot(page)).toBe('root-editor');
        });

    test('lands a useFocusAfterDraw request inside a closed shadow root, and leaves focus where it moved there before the request lands', async ({
        page,
    }) => {
        const errors = await openClosedHooks(page);
        await pressInRoot(page, 'ask-only');
        await expect.poll(() => focusedInRoot(page)).toBe('target');
        await pressInRoot(page, 'ask');
        expect(await focusedInRoot(page)).toBe('second');
        // Still there some frames later, so a request that lands late fails too.
        await frames(page, 10);
        expect(await focusedInRoot(page)).toBe('second');
        expect(errors).toEqual([]);
    });

    test('focuses a useArrivalFocus heading inside a closed shadow root as its key changes, and leaves focus where it moved there first', async ({
        page,
    }) => {
        const errors = await openClosedHooks(page);
        await pressInRoot(page, 'next-only');
        await expect.poll(() => focusedInRoot(page)).toBe('heading');
        await pressInRoot(page, 'next');
        expect(await focusedInRoot(page)).toBe('other');
        await frames(page, 10);
        expect(await focusedInRoot(page)).toBe('other');
        expect(errors).toEqual([]);
    });

    test('focuses a useArrivalFocus heading inside a closed shadow root as its view first draws by a press, and leaves focus where it moved there first', async ({
        page,
    }) => {
        const errors = await openClosedHooks(page);
        await pressInRoot(page, 'open-only');
        await expect.poll(() => focusedInRoot(page)).toBe('view-heading');
        const moved = await openClosedHooks(page);
        await pressInRoot(page, 'open-move');
        expect(await focusedInRoot(page)).toBe('view-other');
        await frames(page, 10);
        expect(await focusedInRoot(page)).toBe('view-other');
        expect(errors).toEqual([]);
        expect(moved).toEqual([]);
    });

    test('focuses a useArrivalFocus heading inside an open shadow root as its view first draws by a form submitted there', async ({
        page,
    }) => {
        const errors = await openClosedHooks(page);
        await pressInRoot(page, 'search', 'openRoot');
        await expect.poll(() => focusedInRoot(page, 'openRoot')).toBe('view-heading');
        expect(errors).toEqual([]);
    });

    /**
     * Submits the form inside the root named by a script, with no key or click, and waits two
     * frames.
     */
    const submitInRoot = (page: Page, root: HookRoot) =>
        page.evaluate(
            (which) =>
                new Promise((done) => {
                    const shadow = (window as unknown as Record<string, ShadowRoot | null>)[which];
                    const form = shadow?.querySelector('form');
                    if (!form) throw new Error(`No form in ${which}`);
                    form.requestSubmit();
                    requestAnimationFrame(() => requestAnimationFrame(done));
                }),
            root
        );

    test('focuses the view a script submits a form in an open shadow root inside a closed one for once focus entered it', async ({
        page,
    }) => {
        const errors = await openClosedHooks(page);
        await page.evaluate(() => {
            (window as unknown as { nestedRoot: ShadowRoot }).nestedRoot
                .getElementById('search')
                ?.focus();
        });
        await submitInRoot(page, 'nestedRoot');
        await expect.poll(() => focusedInRoot(page, 'nestedRoot')).toBe('view-heading');
        expect(errors).toEqual([]);
    });

    test('focuses the view a form in an open shadow root inside a closed one brings by Enter', async ({
        page,
    }) => {
        const errors = await openClosedHooks(page);
        await pressInRoot(page, 'search', 'nestedRoot');
        await expect.poll(() => focusedInRoot(page, 'nestedRoot')).toBe('view-heading');
        expect(errors).toEqual([]);
    });

    for (const key of ['Enter', 'Space'])
        test(`focuses the view a form in an open shadow root brings once focus is on its submit button and ${key} sends it`, async ({
            page,
        }) => {
            const errors = await openClosedHooks(page);
            await pressInRoot(page, 'send', 'openRoot', key);
            await expect.poll(() => focusedInRoot(page, 'openRoot')).toBe('view-heading');
            expect(errors).toEqual([]);
        });

    test('focuses the view a form in an open shadow root brings by a pointer on its submit button', async ({
        page,
    }) => {
        const errors = await openClosedHooks(page);
        await page.locator('#open #send').click();
        await expect.poll(() => focusedInRoot(page, 'openRoot')).toBe('view-heading');
        expect(errors).toEqual([]);
    });

    test('focuses the view a script submits a form in an open shadow root for after a click there', async ({
        page,
    }) => {
        const errors = await openClosedHooks(page);
        await page.locator('#open #open-note').click();
        await submitInRoot(page, 'openRoot');
        await expect.poll(() => focusedInRoot(page, 'openRoot')).toBe('view-heading');
        expect(errors).toEqual([]);
    });

    test('focuses the view a field in an open shadow root brings as it sends its own form once filled, with no key or click', async ({
        page,
    }) => {
        const errors = await openClosedHooks(page, '<div id="auto"></div>');
        await expect.poll(() => focusedInRoot(page, 'autoRoot')).toBe('code');
        await page.evaluate(() => {
            const field = (window as unknown as { autoRoot: ShadowRoot }).autoRoot.getElementById(
                'code'
            ) as HTMLInputElement;
            field.value = '1234';
            field.dispatchEvent(new Event('input', { bubbles: true }));
        });
        await expect.poll(() => focusedInRoot(page, 'autoRoot')).toBe('view-heading');
        expect(errors).toEqual([]);
    });

    test('focuses the view a form in an open shadow root brings where its field had focus before the kit loaded', async ({
        page,
    }) => {
        const errors = await openClosedHooks(
            page,
            '<div id="early"><template shadowrootmode="open"><form><input id="early-code" aria-label="Code"></form><div id="early-holder"></div></template></div>' +
                "<script>document.getElementById('early').shadowRoot.getElementById('early-code').focus();</script>"
        );
        expect(await focusedInRoot(page, 'earlyRoot')).toBe('early-code');
        await submitInRoot(page, 'earlyRoot');
        await expect.poll(() => focusedInRoot(page, 'earlyRoot')).toBe('view-heading');
        expect(errors).toEqual([]);
    });

    test('takes no focus for a view a script submits a form for in an open shadow root focus never entered, then takes it once a click there came before', async ({
        page,
    }) => {
        const errors = await openClosedHooks(page);
        // The limit: nothing told the page the root was there before its submit.
        await submitInRoot(page, 'openRoot');
        await expect
            .poll(() =>
                page.evaluate(
                    () =>
                        !!(window as unknown as { openRoot: ShadowRoot }).openRoot.getElementById(
                            'view-heading'
                        )
                )
            )
            .toBe(true);
        await frames(page, 10);
        expect(await focusedInRoot(page, 'openRoot')).not.toBe('view-heading');
        // A click in the root tells the page, so the next submit's view takes focus.
        await page.locator('#open #open-note').click();
        await submitInRoot(page, 'openRoot');
        await expect.poll(() => focusedInRoot(page, 'openRoot')).toBe('view-heading');
        expect(errors).toEqual([]);
    });

    test('focuses the view a script submits a form for in an open shadow root around a heading the kit reads, with no focus, key or click there', async ({
        page,
    }) => {
        const errors = await openClosedHooks(page, '<div id="read"></div>');
        await expect
            .poll(() =>
                page.evaluate(
                    () =>
                        !!(window as unknown as { readRoot: ShadowRoot }).readRoot.getElementById(
                            'read-heading'
                        )
                )
            )
            .toBe(true);
        await submitInRoot(page, 'readRoot');
        await expect.poll(() => focusedInRoot(page, 'readRoot')).toBe('second-heading');
        expect(errors).toEqual([]);
    });

    test('leaves focus on the field of a frame holding no piece, whose open shadow root it had before the kit loaded, as a form there brings a view', async ({
        page,
    }) => {
        // The page writes the frame and focuses its root's field before the kit's module runs.
        const script = `<script>
        const frame = document.createElement('iframe');
        frame.id = 'frame-early';
        document.querySelector('main').append(frame);
        const doc = frame.contentDocument;
        doc.open();
        doc.write('<!doctype html><body><div id="h"></div></body>');
        doc.close();
        const root = doc.getElementById('h').attachShadow({ mode: 'open' });
        root.innerHTML =
            '<form><input id="frame-code" aria-label="Code"></form><div id="frame-holder"></div>';
        frame.contentWindow.focus();
        root.getElementById('frame-code').focus();
    </script>`;
        const errors = await openClosedHooks(page, script);
        expect(await focusedInRoot(page, 'frameRoot')).toBe('frame-code');
        await submitInRoot(page, 'frameRoot');
        await expect
            .poll(() =>
                page.evaluate(
                    () =>
                        !!(window as unknown as { frameRoot: ShadowRoot }).frameRoot.getElementById(
                            'view-heading'
                        )
                )
            )
            .toBe(true);
        await frames(page, 10);
        expect(await focusedInRoot(page, 'frameRoot')).toBe('frame-code');
        expect(errors).toEqual([]);
    });

    test('focuses the view a form brings in an open shadow root of a frame holding a piece, whose field had focus before the kit loaded', async ({
        page,
    }) => {
        // The page writes the frame and focuses its root's field before the kit's module runs.
        const script = `<script>
        const frame = document.createElement('iframe');
        frame.id = 'frame-early';
        document.querySelector('main').append(frame);
        const doc = frame.contentDocument;
        doc.open();
        doc.write('<!doctype html><body><div id="h"></div><div id="frame-held"></div></body>');
        doc.close();
        const root = doc.getElementById('h').attachShadow({ mode: 'open' });
        root.innerHTML =
            '<form><input id="frame-code" aria-label="Code"></form><div id="frame-holder"></div>';
        frame.contentWindow.focus();
        root.getElementById('frame-code').focus();
    </script>`;
        const errors = await openClosedHooks(page, script);
        expect(await focusedInRoot(page, 'frameRoot')).toBe('frame-code');
        await submitInRoot(page, 'frameRoot');
        await expect.poll(() => focusedInRoot(page, 'frameRoot')).toBe('view-heading');
        expect(errors).toEqual([]);
    });

    for (const side of ['above', 'below'])
        test(`leaves focus on a field a view inside a closed shadow root focuses itself as it first draws, ${side} its useArrivalFocus heading`, async ({
            page,
        }) => {
            const errors = await openClosedHooks(page);
            // A plain view brought by a press takes focus first, so the press is heard and the
            // field is what keeps focus from the heading.
            await pressInRoot(page, 'open-only');
            await expect.poll(() => focusedInRoot(page)).toBe('view-heading');
            await pressInRoot(page, `open-field-${side}`);
            await frames(page, 10);
            expect(await focusedInRoot(page)).toBe('view-field');
            expect(errors).toEqual([]);
        });

    for (const after of ['a Tab', 'a click on nothing'])
        test(`takes no press for a view inside a closed shadow root once ${after} follows it`, async ({
            page,
        }) => {
            const errors = await openClosedHooks(page);
            await pressInRoot(page, 'open-later');
            if (after === 'a Tab') await page.keyboard.press('Tab');
            else
                await page.evaluate(() => {
                    (window as unknown as { closedRoot: ShadowRoot }).closedRoot
                        .getElementById('view-note')
                        ?.click();
                });
            const left = await focusedInRoot(page);
            await expect
                .poll(() =>
                    page.evaluate(
                        () =>
                            !!(
                                window as unknown as { closedRoot: ShadowRoot }
                            ).closedRoot.getElementById('view-heading')
                    )
                )
                .toBe(true);
            await frames(page, 10);
            expect(await focusedInRoot(page)).toBe(left);
            expect(errors).toEqual([]);
        });

    test('takes no focus for a view a first press brings inside a closed shadow root the kit was never handed a node of, and takes it from the next press', async ({
        page,
    }) => {
        const errors = await openClosedHooks(page);
        await pressInRoot(page, 'open-only', 'freshRoot');
        await frames(page, 10);
        expect(await focusedInRoot(page, 'freshRoot')).toBe('open-only');
        // The view's heading is drawn now, so the kit hears the widget from here on.
        await pressInRoot(page, 'open-move', 'freshRoot');
        await pressInRoot(page, 'open-only', 'freshRoot');
        await expect.poll(() => focusedInRoot(page, 'freshRoot')).toBe('view-heading');
        expect(errors).toEqual([]);
    });

    test('focuses the first field in error of a useFormRefusal form inside a closed shadow root, and leaves focus where it moved there before a refusal lands', async ({
        page,
    }) => {
        const errors = await openClosedHooks(page);
        // A field's own failed submit by Enter, with nothing moved.
        await pressInRoot(page, 'name');
        await expect.poll(() => focusedInRoot(page)).toBe('seat');
        // The page's refusal, asked by a button that moves focus to another field once the errors
        // draw.
        await pressInRoot(page, 'refuse-move');
        expect(await focusedInRoot(page)).toBe('other-field');
        await frames(page, 10);
        expect(await focusedInRoot(page)).toBe('other-field');
        expect(errors).toEqual([]);
    });

    test('refuses each useFormRefusal form inside a closed shadow root for its own failed submit alone', async ({
        page,
    }) => {
        const errors = await openClosedHooks(page);
        const refused = () =>
            page.evaluate(() => {
                const counts = window as unknown as { seatRefused?: number; scoreRefused?: number };
                return { seat: counts.seatRefused ?? 0, score: counts.scoreRefused ?? 0 };
            });
        // The second form's own failed submit focuses its own field in error and refuses it alone.
        await pressInRoot(page, 'score-name');
        await expect.poll(() => focusedInRoot(page)).toBe('score');
        expect(await refused()).toEqual({ seat: 0, score: 1 });
        // Then the first form's, which leaves the second as it was.
        await pressInRoot(page, 'name');
        await expect.poll(() => focusedInRoot(page)).toBe('seat');
        expect(await refused()).toEqual({ seat: 1, score: 1 });
        expect(errors).toEqual([]);
    });

    test('focuses the next row inside a closed shadow root as a row removes itself and asks for it', async ({
        page,
    }) => {
        const errors = await openClosedHooks(page);
        await pressInRoot(page, 'remove-one');
        await expect.poll(() => focusedInRoot(page)).toBe('remove-two');
        expect(errors).toEqual([]);
    });
});

for (const name of ['host', 'assignedSlot'] as const)
    test.describe(`on a page whose form is named ${name}`, () => {
        /*
         * A document answers a name it lacks a property for, such as `host` or `assignedSlot`, with a
         * form, image or embed it names so, which a walk out through slots and shadow hosts must never
         * read as a slot or a host, or it climbs from that element back to the document without end.
         * Each call is given a few seconds to return, so a walk that never ends fails here rather than
         * at the test's own timeout.
         */
        const BODY_NAMED = `<main><h1>Shop</h1><form name="${name}"><button type="button" id="outside">Outside</button></form>
<h2 id="title" tabindex="-1">Your list</h2>
<section id="part"><span id="row"></span></section>
<button type="button" id="opener">Edit</button></main>
<dialog class="dk-dialog" id="fields" aria-labelledby="fields-title"><h2 id="fields-title">Your name</h2>
<form class="dk-close" method="dialog"><button type="submit" class="dk-button">Close</button></form>
<input id="name" aria-label="Name" autofocus></dialog>
<dialog class="dk-dialog" id="titled" aria-labelledby="titled-title"><h2 class="dk-dialog-title" id="titled-title" tabindex="-1">Edit the round</h2>
<form class="dk-close" method="dialog"><button type="submit" class="dk-button">Close</button></form>
<input id="score" aria-label="Score"></dialog>`;

        const SCRIPT_NAMED = `import { attachDialog, keepFocus } from './controls.js';
document.querySelector('#row').attachShadow({ mode: 'open' }).innerHTML = '<button type="button" id="inner">Remove</button>';
window.watch = () => keepFocus(document.querySelector('#part'), 'title');
window.openFields = attachDialog(document.querySelector('#fields'));
window.openTitled = attachDialog(document.querySelector('#titled'));
window.ready = true;`;

        type Named = { watch: () => void; openFields: () => void; openTitled: () => void };

        const openNamed = async (page: Page) => {
            await servePage(page, { title: 'Shop', body: BODY_NAMED, script: SCRIPT_NAMED });
            await page.waitForFunction(() => 'ready' in window);
            expect(
                await page.evaluate(
                    (named) =>
                        (document as unknown as Record<string, unknown>)[named] instanceof
                        HTMLFormElement,
                    name
                )
            ).toBe(true);
        };

        /** Whether a call made in the page returns within a few seconds. */
        const returns = async (call: Promise<unknown>): Promise<boolean> =>
            Promise.race([
                call.then(() => true),
                new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 3000)),
            ]);

        test('watches a part with focus outside it, then keeps focus as a host whose shadow root has it goes', async ({
            page,
        }) => {
            await openNamed(page);
            await page.locator('#outside').focus();
            expect(await returns(page.evaluate(() => (window as unknown as Named).watch()))).toBe(
                true
            );
            await page.locator('#inner').focus();
            await page.evaluate(() => document.querySelector('#row')?.remove());
            await expect(page.locator('#title')).toBeFocused();
        });

        test('opens a dialog on the field that took its autofocus', async ({ page }) => {
            await openNamed(page);
            await page.locator('#outside').focus();
            expect(
                await returns(page.evaluate(() => (window as unknown as Named).openFields()))
            ).toBe(true);
            await expect(page.locator('#name')).toBeFocused();
        });

        test('opens a dialog on its title where nothing in it asked for focus', async ({
            page,
        }) => {
            await openNamed(page);
            await page.locator('#outside').focus();
            expect(
                await returns(page.evaluate(() => (window as unknown as Named).openTitled()))
            ).toBe(true);
            await expect(page.locator('#titled-title')).toBeFocused();
        });
    });
