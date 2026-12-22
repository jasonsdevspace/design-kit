// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';

import { attachForm } from './form.js';

/*
 * A refused form in jsdom, which runs no layout and gives an element no `scrollIntoView`, so the
 * refusal scrolls nothing there and still moves focus. The browser tests hold what is scrolled.
 */

afterEach(() => {
    document.body.innerHTML = '';
});

/** Past the frame a refusal waits. */
const frame = () =>
    new Promise<void>((done) => {
        requestAnimationFrame(() => {
            done();
        });
    });

describe("a refused form in a page's unit test", () => {
    it('focuses the field in error where an element has no scrollIntoView', async () => {
        expect((Element.prototype as Partial<Element>).scrollIntoView).toBeUndefined();
        document.body.innerHTML =
            '<form><label for="name">Name</label><input id="name" required>' +
            '<button type="submit">Save</button></form>';
        const form = document.querySelector('form');
        const button = document.querySelector('button');
        if (!form || !button) throw new Error('the form should be drawn');
        const said: string[] = [];
        attachForm(form, {
            say: (message) => {
                said.push(typeof message === 'function' ? (message() ?? '') : message);
            },
        });
        button.focus();
        button.click();
        await frame();
        expect(said).toEqual(['Name: Error: Enter a value.']);
        expect(document.activeElement).toBe(document.querySelector('#name'));
    });
});
