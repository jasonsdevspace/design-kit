// @vitest-environment jsdom
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { siteHeaderTools } from '../examples/examples.js';
import { attachContents } from './contents.js';
import { drawnBefore, isDrawn } from './find.js';
import { holds, homeOf } from './focus.js';
import { keepFocus } from './kept.js';
import { attachPopover } from './popover.js';
import { Toast } from './react.js';
import { attachRoving } from './roving.js';
import { attachSiteHeader } from './site-header.js';
import { attachSitePages } from './site-pages.js';
import { attachToast } from './toast.js';

/*
 * Whether an element is drawn, read in jsdom as a page's unit tests read it. jsdom has no
 * `checkVisibility` and runs no layout, so the kit reads what needs none: whether the element is on
 * the page, `display` on it or around it through the slot that draws it and a shadow root's host,
 * `content-visibility` around it, a closed details past its summary, and `visibility` where asked.
 * The browser tests hold the browser's own check. jsdom has no `ResizeObserver` or
 * `IntersectionObserver` either, so the controls that watch a size or a crossing attach and work
 * here with no stub.
 */

afterEach(() => {
    document.body.innerHTML = '';
});

/** The element the id names, after the markup given is written into the page. */
const drawnIn = (markup: string, id: string): Element => {
    document.body.innerHTML = markup;
    const element = document.getElementById(id);
    if (!element) throw new Error(`no element ${id}`);
    return element;
};

/** How many times a walk may read a name before it is taken to loop. */
const BOUND = 100;

/**
 * Sets each name on the object given to the value given, as a browser gives a form's named control
 * or a document's named element in place of its own property, which jsdom does not. Each read is
 * counted and one past the bound throws, naming the property, since a walk that loops never yields
 * to the test's timeout, so it fails here under its own test's name.
 */
const named = (on: object, values: Record<string, unknown>): void => {
    for (const [name, value] of Object.entries(values)) {
        let reads = 0;
        Object.defineProperty(on, name, {
            configurable: true,
            get: () => {
                reads += 1;
                if (reads > BOUND) throw new Error(`read ${name} more than ${String(BOUND)} times`);
                return value;
            },
        });
    }
};

/**
 * A form in a section of the page's main, holding a control named after each name given, then two
 * buttons, with each name set on the form as a browser reads it. It gives the buttons and the main.
 */
const namedForm = (names: readonly string[]) => {
    document.body.innerHTML =
        '<main><section><form id="form">' +
        names.map((name) => `<input name="${name}" aria-label="${name}">`).join('') +
        '<button id="first">Save</button><button id="second">Undo</button></form></section></main>';
    const form = document.getElementById('form') as HTMLFormElement;
    named(form, Object.fromEntries(names.map((name) => [name, form.elements.namedItem(name)])));
    const [first, second] = [...form.querySelectorAll('button')];
    if (!first || !second) throw new Error('expected two buttons');
    return { first, second, main: document.querySelector('main') as HTMLElement };
};

describe('isDrawn with no checkVisibility', () => {
    it('has no checkVisibility to call in jsdom', () => {
        expect((document.body as Partial<Element>).checkVisibility).toBeUndefined();
    });

    it('reads an element in a hidden part as out of sight with no checkVisibility', () => {
        expect(isDrawn(drawnIn('<div hidden><button id="in">Save</button></div>', 'in'))).toBe(
            false
        );
    });

    it('reads an element inside a closed dialog as out of sight, and in an open one as drawn', () => {
        expect(isDrawn(drawnIn('<dialog><button id="in">Save</button></dialog>', 'in'))).toBe(
            false
        );
        expect(isDrawn(drawnIn('<dialog open><button id="in">Save</button></dialog>', 'in'))).toBe(
            true
        );
    });

    it('reads an element under display none, as a hidden Activity gives it, as out of sight', () => {
        const markup =
            '<div style="display: none !important"><p><a id="in" href="#">Go</a></p></div>';
        expect(isDrawn(drawnIn(markup, 'in'))).toBe(false);
    });

    it('reads an element inside a shadow root whose host is not displayed as out of sight', () => {
        document.body.innerHTML = '<div id="host"></div>';
        const host = document.getElementById('host') as HTMLElement;
        host.attachShadow({ mode: 'open' }).innerHTML = '<p><button id="in">Save</button></p>';
        const inside = host.shadowRoot?.getElementById('in') as Element;
        expect(isDrawn(inside)).toBe(true);
        host.style.display = 'none';
        expect(isDrawn(inside)).toBe(false);
    });

    it('reads a closed details past its summary as out of sight, and its summary as drawn', () => {
        const markup =
            '<details><summary id="summary">More</summary><p><a id="in" href="#">Go</a></p></details>';
        expect(isDrawn(drawnIn(markup, 'in'))).toBe(false);
        expect(isDrawn(drawnIn(markup, 'summary'))).toBe(true);
        expect(isDrawn(drawnIn(markup.replace('<details>', '<details open>'), 'in'))).toBe(true);
    });

    it('reads a second summary of a closed details as out of sight, as its content', () => {
        const markup =
            '<details><summary id="first">More</summary><summary id="second">Again</summary></details>';
        expect(isDrawn(drawnIn(markup, 'first'))).toBe(true);
        expect(isDrawn(drawnIn(markup, 'second'))).toBe(false);
    });

    it("reads a slot's own content as out of sight where something is slotted into it", () => {
        document.body.innerHTML = '<div id="host"></div>';
        const host = document.getElementById('host') as HTMLElement;
        const root = host.attachShadow({ mode: 'open' });
        root.innerHTML = '<slot><button id="fallback">Default</button></slot>';
        const fallback = root.getElementById('fallback') as Element;
        expect(isDrawn(fallback)).toBe(true);
        host.append(document.createElement('p'));
        expect(isDrawn(fallback)).toBe(false);
    });

    it('reads an element under visibility hidden as out of sight only where asked', () => {
        const markup = '<div style="visibility: hidden"><button id="in">Save</button></div>';
        expect(isDrawn(drawnIn(markup, 'in'), true)).toBe(false);
        expect(isDrawn(drawnIn(markup, 'in'))).toBe(true);
        expect(isDrawn(drawnIn('<p id="in">Words</p>', 'in'), true)).toBe(true);
    });

    it('reads an element whose own display is contents as out of sight, and its children as drawn', () => {
        const markup =
            '<div id="part" style="display: contents"><p id="words">Words <button id="in">Save</button></p></div>';
        expect(isDrawn(drawnIn(markup, 'part'))).toBe(false);
        expect(isDrawn(drawnIn(markup, 'words'))).toBe(true);
        expect(isDrawn(drawnIn(markup, 'in'), true)).toBe(true);
    });

    it("reads a closed popover and its controls as out of sight, and one a page's sheet draws as drawn", () => {
        const markup = '<div id="list" popover><button id="in">Save</button></div>';
        expect(isDrawn(drawnIn(markup, 'list'))).toBe(false);
        expect(isDrawn(drawnIn(markup, 'in'))).toBe(false);
        const drawn = `<style>[popover] { display: block }</style>${markup}`;
        expect(isDrawn(drawnIn(drawn, 'in'))).toBe(true);
    });

    it("reads the element's computed style once, where visibility is asked as well", () => {
        const button = drawnIn('<div><p><button id="in">Save</button></p></div>', 'in');
        // The window read through the DOM's own getter, as the kit reads it, which under the test
        // runner is jsdom's own rather than the global the runner gives as the document's.
        const view = Reflect.get(Document.prototype, 'defaultView', document) as Window;
        const read = vi.spyOn(view, 'getComputedStyle');
        try {
            expect(isDrawn(button, true)).toBe(true);
            expect(read.mock.calls.filter(([element]) => element === button)).toHaveLength(1);
        } finally {
            read.mockRestore();
        }
    });

    it('reads an element of a document with no window as out of sight', () => {
        const doc = document.implementation.createHTMLDocument();
        doc.body.innerHTML = '<p><button id="in">Save</button></p>';
        const button = doc.getElementById('in') as Element;
        expect(doc.defaultView).toBeNull();
        expect(button.isConnected).toBe(true);
        expect(isDrawn(button)).toBe(false);
        expect(isDrawn(button, true)).toBe(false);
    });

    it('reads the root as drawn where its display is contents, which jsdom computes as a block', () => {
        const button = drawnIn(
            '<style>html { display: contents }</style><p><button id="in">Save</button></p>',
            'in'
        );
        expect(getComputedStyle(document.documentElement).display).toBe('block');
        expect(isDrawn(document.documentElement)).toBe(true);
        expect(isDrawn(button)).toBe(true);
    });

    it('reads an element taken from the page as out of sight', () => {
        const element = drawnIn('<p><button id="in">Save</button></p>', 'in');
        element.remove();
        expect(isDrawn(element)).toBe(false);
    });

    it('reads an element inside a part hidden until found as out of sight, and the part as drawn', () => {
        const markup =
            '<div id="part" hidden="until-found"><p><a id="in" href="#">Go</a></p></div>';
        expect(isDrawn(drawnIn(markup, 'in'))).toBe(false);
        expect(isDrawn(drawnIn(markup, 'part'))).toBe(true);
    });

    it('reads slotted content by the slot that draws it, and content no slot takes as out of sight', () => {
        document.body.innerHTML =
            '<div id="host"><button id="slotted">Save</button><button id="loose" slot="none">Skip</button></div>';
        const host = document.getElementById('host') as HTMLElement;
        const root = host.attachShadow({ mode: 'open' });
        root.innerHTML = '<div id="wrap"><slot></slot></div>';
        const slotted = document.getElementById('slotted') as Element;
        expect(isDrawn(slotted)).toBe(true);
        expect(isDrawn(document.getElementById('loose') as Element)).toBe(false);
        (root.getElementById('wrap') as HTMLElement).style.display = 'none';
        expect(isDrawn(slotted)).toBe(false);
    });

    it('stops at the document on a page whose form is named host or defaultView', () => {
        // jsdom gives a form named host in place of the document's own, but refuses a property set
        // under a name it gives, so the form here carries none and the document is given it as a
        // browser reads it, to count each read.
        const markup = '<form></form><p><button id="in">Save</button></p>';
        const button = drawnIn(markup, 'in');
        const form = document.querySelector('form');
        named(document, { host: form, defaultView: form });
        try {
            expect(isDrawn(button)).toBe(true);
        } finally {
            delete (document as Partial<Record<'host' | 'defaultView', unknown>>).host;
            delete (document as Partial<Record<'host' | 'defaultView', unknown>>).defaultView;
        }
    });

    it('returns from the walk past a form whose controls are named for what it climbs by', () => {
        const { first } = namedForm([
            'shadowRoot',
            'assignedSlot',
            'parentElement',
            'parentNode',
            'matches',
            'ownerDocument',
            'isConnected',
        ]);
        const form = document.getElementById('form') as Element;
        expect(isDrawn(first)).toBe(true);
        expect(isDrawn(form)).toBe(true);
        (document.querySelector('section') as HTMLElement).hidden = true;
        expect(isDrawn(first)).toBe(false);
        expect(isDrawn(form)).toBe(false);
    });

    it("calls the browser's own method, which a form's control named for it does not answer for", () => {
        const button = drawnIn(
            '<form id="form"><input name="checkVisibility"><button id="in">Save</button></form>',
            'in'
        );
        const form = document.getElementById('form') as HTMLFormElement;
        named(form, { checkVisibility: form.elements.namedItem('checkVisibility') });
        const asked: unknown[] = [];
        Object.defineProperty(Element.prototype, 'checkVisibility', {
            configurable: true,
            value: (options: unknown) => {
                asked.push(options);
                return true;
            },
        });
        try {
            expect(isDrawn(button, true)).toBe(true);
            expect(isDrawn(form)).toBe(true);
        } finally {
            delete (Element.prototype as Partial<Element>).checkVisibility;
        }
        expect(asked).toEqual([{ visibilityProperty: true }, { visibilityProperty: false }]);
    });
});

describe('the walks past a form whose controls are named for what they climb by', () => {
    const names = ['matches', 'parentElement', 'assignedSlot', 'parentNode'];

    it("finds the page's main as the place focus goes when nothing nearer takes it", () => {
        const { first, main } = namedForm(names);
        expect(homeOf(first)()).toEqual([main]);
    });

    it('orders two controls of the form as the page draws them, either way round', () => {
        const { first, second } = namedForm(names);
        expect(drawnBefore(first, second)).toBe(true);
        expect(drawnBefore(second, first)).toBe(false);
    });
});

describe("the reads past a page's named elements", () => {
    it('orders a form slotted into a place as the place draws it, where a control is named nodeType', () => {
        document.body.innerHTML =
            '<div id="host"><form id="form"><input name="nodeType"></form></div>';
        const host = document.getElementById('host') as HTMLElement;
        const form = document.getElementById('form') as HTMLFormElement;
        const root = host.attachShadow({ mode: 'open' });
        root.innerHTML = '<div><slot></slot></div><button id="after">Save</button>';
        named(form, { nodeType: form.elements.namedItem('nodeType') });
        const after = root.getElementById('after') as Element;
        expect(drawnBefore(form, after)).toBe(true);
        expect(drawnBefore(after, form)).toBe(false);
    });

    it.each([
        ['a control', '<input name="ownerDocument">'],
        ['two controls', '<input name="ownerDocument"><input name="ownerDocument">'],
    ])(
        'hears no window for a form with %s named ownerDocument, and throws nothing',
        async (_, controls) => {
            document.body.innerHTML = `<form>${controls}</form>`;
            const form = document.querySelector('form') as HTMLFormElement;
            named(form, { ownerDocument: form.elements.namedItem('ownerDocument') });
            const { hearIn } = await import('./presses.js');
            expect(() => {
                hearIn(form)();
            }).not.toThrow();
        }
    );

    it('counts a form slotted into a place as inside it, where a control is named nodeType', () => {
        document.body.innerHTML =
            '<div id="host"><form id="form"><input name="nodeType"></form></div>';
        const host = document.getElementById('host') as HTMLElement;
        const form = document.getElementById('form') as HTMLFormElement;
        const root = host.attachShadow({ mode: 'open' });
        root.innerHTML = '<div id="place"><slot></slot></div>';
        named(form, { nodeType: form.elements.namedItem('nodeType') });
        expect(holds(root.getElementById('place') as Element, form)).toBe(true);
    });

    it("hears a frame's window blur, and no form its document names defaultView", async () => {
        document.body.innerHTML = '<iframe></iframe>';
        const frame = document.querySelector('iframe') as HTMLIFrameElement;
        const doc = frame.contentDocument as Document;
        const view = frame.contentWindow as Window;
        // jsdom refuses a property set under a name it gives, so the form carries none, and the
        // document is given it as a browser reads it.
        doc.body.innerHTML = '<form></form><button>Save</button>';
        const form = doc.querySelector('form') as HTMLFormElement;
        named(doc, { defaultView: form });
        const onForm = vi.spyOn(form, 'addEventListener');
        const onView = vi.spyOn(view, 'addEventListener');
        const { hearIn } = await import('./presses.js');
        const letGo = hearIn(doc.querySelector('button'));
        try {
            expect(onView).toHaveBeenCalledWith('blur', expect.any(Function));
            expect(onForm).not.toHaveBeenCalled();
        } finally {
            letGo();
            delete (doc as Partial<Record<'defaultView', unknown>>).defaultView;
        }
    });
});

/**
 * Waits past the moment `keepFocus` moves focus, a task after the second frame after the change,
 * with a frame and a task to spare, since the frames this asks for first run before those the
 * watch asks for as it hears the change.
 */
const pastLanding = () =>
    new Promise<void>((done) => {
        requestAnimationFrame(() =>
            requestAnimationFrame(() =>
                requestAnimationFrame(() => setTimeout(() => setTimeout(done)))
            )
        );
    });

describe('keepFocus with no checkVisibility', () => {
    /** Watches the part with focus on its button, and gives the part and each error heard. */
    const watched = () => {
        document.body.innerHTML =
            '<h2 id="heading" tabindex="-1">Filters</h2><div id="part"><button id="blue">Blue</button></div>';
        const part = document.getElementById('part') as HTMLElement;
        const errors: unknown[] = [];
        const heard = (event: ErrorEvent) => {
            errors.push(event.error);
            event.preventDefault();
        };
        window.addEventListener('error', heard);
        const stop = keepFocus(part, 'heading');
        (document.getElementById('blue') as HTMLElement).focus();
        return {
            part,
            errors,
            stop: () => {
                stop();
                window.removeEventListener('error', heard);
            },
        };
    };

    it('leaves focus where it is as a part it watches changes with focus inside', async () => {
        const { part, errors, stop } = watched();
        try {
            part.append(document.createElement('p'));
            await pastLanding();
            expect(errors).toEqual([]);
            expect(document.activeElement?.id).toBe('blue');
        } finally {
            stop();
        }
    });

    it('moves focus to the target as the part holding the focused control is hidden', async () => {
        const { part, errors, stop } = watched();
        try {
            part.hidden = true;
            await pastLanding();
            expect(errors).toEqual([]);
            expect(document.activeElement?.id).toBe('heading');
        } finally {
            stop();
        }
    });
});

describe('the controls with no ResizeObserver or IntersectionObserver', () => {
    it('has no ResizeObserver to build in jsdom', () => {
        expect((globalThis as Partial<typeof globalThis>).ResizeObserver).toBeUndefined();
    });

    it("attaches a toolbar and moves its stop with the arrow keys, then puts back each cell's own", () => {
        document.body.innerHTML =
            '<div class="dk-button-grid" role="group" aria-label="Score">' +
            ['1', '2', '3']
                .map((label) => `<button class="dk-button" type="button">${label}</button>`)
                .join('') +
            '</div>';
        const group = document.querySelector<HTMLElement>('.dk-button-grid') as HTMLElement;
        const cells = [...group.querySelectorAll('button')];
        const stop = attachRoving(group);
        try {
            expect(group.getAttribute('role')).toBe('toolbar');
            expect(cells.map((cell) => cell.tabIndex)).toEqual([0, -1, -1]);
            cells[0]?.focus();
            cells[0]?.dispatchEvent(
                new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })
            );
            expect(document.activeElement).toBe(cells[1]);
            expect(cells.map((cell) => cell.tabIndex)).toEqual([-1, 0, -1]);
            cells[1]?.dispatchEvent(
                new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true })
            );
            expect(document.activeElement).toBe(cells[2]);
        } finally {
            stop();
        }
        expect(cells.some((cell) => cell.hasAttribute('tabindex'))).toBe(false);
        expect(group.getAttribute('role')).toBe('group');
    });

    it('attaches the toast, shows a message and dismisses it, and takes down', async () => {
        document.body.innerHTML = renderToStaticMarkup(createElement(Toast));
        const element = document.querySelector<HTMLElement>('.dk-toast') as HTMLElement;
        const held = new AbortController();
        const show = attachToast(element, { signal: held.signal });
        const dismiss = show('Round saved.');
        expect(element.querySelector('.dk-toast-message')?.textContent).toBe('Round saved.');
        expect(element.classList.contains('dk-toast-shown')).toBe(true);
        dismiss();
        expect(element.classList.contains('dk-toast-shown')).toBe(false);
        expect(element.querySelector('.dk-toast-message')?.textContent).toBe('');
        held.abort();
        // The takedown runs a microtask after the abort, as the controls take down.
        await Promise.resolve();
        show('Round saved again.');
        expect(element.classList.contains('dk-toast-shown')).toBe(false);
    });

    it('attaches the site header, measures it, and takes down', () => {
        document.body.innerHTML = renderToStaticMarkup(siteHeaderTools);
        const header = document.querySelector<HTMLElement>('.dk-site-header') as HTMLElement;
        const root = document.documentElement;
        const stop = attachSiteHeader(header);
        expect(root.style.getPropertyValue('--_dk-site-header')).toBe('0px');
        stop();
        expect(root.style.getPropertyValue('--_dk-site-header')).toBe('');
    });

    it('has no IntersectionObserver to build in jsdom', () => {
        expect((globalThis as Partial<typeof globalThis>).IntersectionObserver).toBeUndefined();
    });

    it('attaches the contents list, marks nothing, follows a resize, and takes down', async () => {
        document.body.innerHTML = `<main class="dk-page">
<nav class="dk-contents" id="contents" aria-labelledby="contents-name">
<div class="dk-contents-list" style="position: sticky">
<p class="dk-eyebrow" id="contents-name">On this page</p>
<ul role="list"><li><a href="#rules">Rules</a></li><li><a href="#scores">Scores</a></li></ul>
</div>
</nav>
<section><h2 id="rules">Rules</h2></section>
<section><h2 id="scores">Scores</h2></section>
</main>
<footer>Made by hand</footer>`;
        const nav = document.getElementById('contents') as HTMLElement;
        const stop = attachContents(nav);
        expect(attachContents(nav)).toBe(stop);
        window.dispatchEvent(new Event('resize'));
        document.documentElement.style.scrollPaddingBlockStart = '48px';
        await Promise.resolve();
        expect(document.querySelector('[aria-current]')).toBeNull();
        stop();
        document.documentElement.style.removeProperty('scroll-padding-block-start');
        const again = attachContents(nav);
        expect(again).not.toBe(stop);
        again();
    });

    it('attaches a button whose panel opens under it, which jsdom never opens, and takes down', () => {
        document.body.innerHTML = `<button type="button" id="color-button" popovertarget="color">Color</button>
<div class="dk-panel dk-popover" id="color" popover role="group" aria-label="Filter by color" tabindex="-1"><button type="button" id="clear">Clear</button></div>`;
        const button = document.getElementById('color-button') as HTMLButtonElement;
        const stop = attachPopover(button);
        expect(attachPopover(button)).toBe(stop);
        const clear = document.getElementById('clear');
        clear?.focus();
        button.click();
        expect(document.activeElement).toBe(clear);
        button.focus();
        button.blur();
        stop();
        const again = attachPopover(button);
        expect(again).not.toBe(stop);
        again();
        expect(() => {
            attachPopover(button, { signal: AbortSignal.abort() })();
        }).not.toThrow();
    });

    it('attaches the pages button of the site header, and takes down', () => {
        document.body.innerHTML = renderToStaticMarkup(siteHeaderTools);
        const button = document.querySelector<HTMLButtonElement>(
            '.dk-site-pages-button'
        ) as HTMLButtonElement;
        const stop = attachSitePages(button);
        expect(attachSitePages(button)).toBe(stop);
        stop();
    });
});
