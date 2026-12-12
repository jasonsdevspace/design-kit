// @vitest-environment jsdom
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';

import { siteHeaderTools } from '../examples/examples.js';
import { isDrawn } from './find.js';
import { keepFocus } from './kept.js';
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
 * The browser tests hold the browser's own check. jsdom has no `ResizeObserver` either, so the
 * controls that watch a size attach and work here with no stub.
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

    it('stops at the document on a page whose form is named host', () => {
        const markup = '<form name="host"></form><p><button id="in">Save</button></p>';
        expect(isDrawn(drawnIn(markup, 'in'))).toBe(true);
    });

    it('returns from the walk past a form whose controls are named for what it climbs by', () => {
        const names = ['shadowRoot', 'assignedSlot', 'parentElement', 'parentNode', 'matches'];
        const markup =
            '<section><form id="form">' +
            names.map((name) => `<input name="${name}" aria-label="${name}">`).join('') +
            '<button id="in">Save</button></form></section>';
        const button = drawnIn(markup, 'in');
        const form = document.getElementById('form') as HTMLFormElement;
        // A browser gives a form's named control in place of its own property of that name, which
        // jsdom does not, so each is set on the form as a browser reads it.
        for (const name of names)
            Object.defineProperty(form, name, { value: form.elements.namedItem(name) });
        expect(isDrawn(button)).toBe(true);
        (document.querySelector('section') as HTMLElement).hidden = true;
        expect(isDrawn(button)).toBe(false);
    });

    it('calls the method where an element has its own', () => {
        const element = drawnIn('<div hidden><button id="in">Save</button></div>', 'in');
        const asked: unknown[] = [];
        Object.defineProperty(element, 'checkVisibility', {
            value: (options: unknown) => {
                asked.push(options);
                return true;
            },
        });
        expect(isDrawn(element, true)).toBe(true);
        expect(asked).toEqual([{ visibilityProperty: true }]);
    });
});

describe('keepFocus with no checkVisibility', () => {
    it('reports no error as a part it watches changes with focus inside', async () => {
        document.body.innerHTML =
            '<h2 id="heading" tabindex="-1">Filters</h2><div id="part"><button id="blue">Blue</button></div>';
        const part = document.getElementById('part') as Element;
        const errors: unknown[] = [];
        const heard = (event: ErrorEvent) => {
            errors.push(event.error);
            event.preventDefault();
        };
        window.addEventListener('error', heard);
        const stop = keepFocus(part, 'heading');
        try {
            (document.getElementById('blue') as HTMLElement).focus();
            part.append(document.createElement('p'));
            await new Promise((done) => setTimeout(done, 0));
            expect(errors).toEqual([]);
            expect(document.activeElement?.id).toBe('blue');
        } finally {
            stop();
            window.removeEventListener('error', heard);
        }
    });
});

describe('the controls with no ResizeObserver', () => {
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

describe('the one guarded call', () => {
    it('writes checkVisibility only inside isDrawn in find.ts', () => {
        // The folder is read by its path, since jsdom's own URL stands in for Node's here.
        const folder = dirname(fileURLToPath(import.meta.url));
        const modules = readdirSync(folder).filter(
            (file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file)
        );
        const found: string[] = [];
        for (const file of modules) {
            let source = readFileSync(join(folder, file), 'utf8');
            if (file === 'find.ts') {
                const start = source.indexOf('export const isDrawn');
                const end = source.indexOf('\n};\n', start);
                expect(start).toBeGreaterThan(-1);
                source = source.slice(0, start) + source.slice(end);
            }
            if (source.includes('checkVisibility')) found.push(file);
        }
        expect(found).toEqual([]);
    });

    it('names ResizeObserver only inside sizeWatch in find.ts, and in contents.ts', () => {
        const folder = dirname(fileURLToPath(import.meta.url));
        const modules = readdirSync(folder).filter(
            (file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file)
        );
        const found: string[] = [];
        for (const file of modules) {
            let source = readFileSync(join(folder, file), 'utf8');
            if (file === 'find.ts') {
                const named = source.indexOf('export const sizeWatch');
                const start = source.lastIndexOf('/**', named);
                const end = source.indexOf(';\n', named);
                expect(named).toBeGreaterThan(-1);
                source = source.slice(0, start) + source.slice(end);
            }
            if (source.includes('ResizeObserver')) found.push(file);
        }
        // The contents list also builds IntersectionObservers, which jsdom lacks as well, so a
        // unit test of it stubs both and a guard on its size watch alone would change nothing.
        expect(found).toEqual(['contents.ts']);
    });
});
